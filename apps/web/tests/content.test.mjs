import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import next from 'next'
import { pageTag } from '@repo/types/page'

// Exercise the built app and its actual Next cache against a controllable CMS.
const pages = new Map()
let discoveryOffline = false
let legacy = false
let generation = 0
const delayed = new Map()
const overrides = new Map()
const seo = { title: null, description: null, image: null, noIndex: false }
const hero = (heading) => ({ blockType: 'hero', heading, subheading: null, image: null })
const requests = []
const previews = []
let siteName = 'Test site'
const cms = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  requests.push(url.pathname)
  res.setHeader('Content-Type', 'application/json')
  if (overrides.has(url.pathname)) return res.end(JSON.stringify(overrides.get(url.pathname)))
  if (url.pathname === '/api/content-revisions') {
    if (legacy) return res.writeHead(404).end()
    return res.end(
      JSON.stringify({
        version: 1,
        pages: String(generation),
        posts: String(generation),
        settings: String(generation),
      }),
    )
  }
  if (url.pathname === '/api/globals/site-settings/dto') {
    if (!siteName) return res.writeHead(503).end()
    return res.end(JSON.stringify({ siteName }))
  }
  if (url.pathname === '/api/discovery') {
    if (discoveryOffline) return res.writeHead(503).end()
    return res.end(JSON.stringify({ entries: [], next: null }))
  }
  const slug = decodeURIComponent(url.pathname.slice('/api/pages/slug/'.length))
  if (url.searchParams.get('draft') === 'true') {
    previews.push(req.headers.cookie)
    return res.end(
      JSON.stringify({
        id: 8,
        slug,
        title: 'Draft',
        _status: 'draft',
        seo,
        content: [hero('Preview copy')],
      }),
    )
  }
  const heading = pages.get(slug)
  const delay = delayed.get(slug)
  if (delay) {
    delayed.delete(slug)
    delay.started.resolve()
    await delay.resume.promise
  }
  if (heading === 503) return res.writeHead(503).end()
  if (heading === 'invalid-json') return res.end('<html>Unavailable</html>')
  if (!heading) return res.writeHead(404).end()
  res.end(
    JSON.stringify({
      id: 7,
      slug,
      title: heading,
      _status: 'published',
      seo,
      ...(!legacy && { contentLanguage: 'zh', indexableLanguages: ['zh'] }),
      content: heading === 'bad-faq' ? [{ blockType: 'faq', heading }] : [hero(heading)],
    }),
  )
})

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return `http://127.0.0.1:${server.address().port}`
}

let app, web, base
before(async () => {
  process.env.PAYLOAD_API_URL = `${await listen(cms)}/api`
  process.env.REVALIDATE_SECRET = 'web-content-test'
  process.env.SITE_LANGUAGE = 'zh-Hans'
  process.env.SITE_URL = 'https://www.example.com'
  app = next({ dev: false, hostname: '127.0.0.1' })
  await app.prepare()
  web = createServer(app.getRequestHandler())
  base = await listen(web)
})
after(async () => {
  web?.close()
  cms.close()
  await app?.close()
})

async function html(path, expectedStatus = 200, headers) {
  const response = await fetch(base + path, { headers })
  const body = await response.text()
  assert.equal(response.status, expectedStatus, path)
  return body.replaceAll(/<script[^>]*>[\s\S]*?<\/script>/g, '')
}

async function invalidate(tags) {
  const response = await fetch(base + '/api/revalidate', {
    method: 'POST',
    headers: { Authorization: 'Bearer web-content-test', 'Content-Type': 'application/json' },
    body: JSON.stringify({ tags }),
  })
  assert.equal(response.status, 200)
  await response.text()
}

test('uses the runtime CMS for / and permanently redirects /home', async () => {
  pages.set('home', 'Published homepage')
  const body = await html('/')
  assert.match(body, /<title>Published homepage \| Test site<\/title>/)
  assert.match(body, /<html lang="zh-Hans"/)
  assert.match(body, /hreflang="zh-CN"|hrefLang="zh-CN"/)
  const canonical = body.match(/rel="canonical" href="([^"]+)"/)?.[1]
  assert.equal(new URL(canonical).href, 'https://www.example.com/zh')
  const redirect = await fetch(base + '/home', { redirect: 'manual' })
  assert.equal(redirect.status, 308)
  assert.equal(new URL(redirect.headers.get('location'), base).pathname, '/zh')
})

test('encodes a Chinese or space-containing slug exactly once', async () => {
  for (const slug of ['关于', 'our team']) {
    pages.set(slug, 'Correct path')
    const path = '/' + encodeURIComponent(slug)
    const body = await html(path + '?source=campaign')
    assert.match(body, /<title>Correct path \| Test site<\/title>/)
    assert.ok(body.includes(`rel="canonical" href="https://www.example.com/zh${path}"`))
    assert.equal(requests.filter((url) => url === '/api/pages/slug' + path).length, 1)
  }
})

test('previews are private, not indexed and forward only the Payload token', async () => {
  const path = '/zh/preview?slug=preview-test'
  const anonymous = await html(path)
  assert.match(anonymous, /name="robots" content="noindex, nofollow"/)
  assert.doesNotMatch(anonymous, /rel="canonical"|Preview copy/)
  assert.equal(previews.length, 0)
  for (const token of ['editor-one', 'editor-two']) {
    const body = await html(path, 200, { Cookie: `other=value; payload-token=${token}` })
    assert.match(body, /Preview copy/)
    assert.doesNotMatch(body, /rel="canonical"/)
  }
  assert.deepEqual(previews, ['payload-token=editor-one', 'payload-token=editor-two'])
  await html('/preview-test', 404)
})

test('a pages notification refreshes cached referring pages', async () => {
  pages.set('referrer', 'Old reference')
  assert.match(await html('/referrer'), /Old reference/)
  pages.set('referrer', 'Changed reference')
  await invalidate(['pages'])
  assert.match(await html('/referrer'), /Changed reference/)
})

test('a transient outage does not poison the page cache or mimic a missing page', async () => {
  for (const cause of [503, 'invalid-json']) {
    const slug = 'recovery-' + cause
    pages.set(slug, cause)
    const failure = await html('/' + slug, 500)
    assert.doesNotMatch(failure, /This page could not be found/)
    pages.set(slug, 'Back online')
    assert.match(await html('/' + slug), /Back online/)
  }
})

test('the site name fallback lasts only for the failed request', async () => {
  await invalidate(['site-settings'])
  siteName = null
  assert.match(await html('/'), /next-payload/)
  siteName = 'Restored site'
  assert.match(await html('/'), /Restored site/)
})

test('publication, edits and deletion are visible on the first read after notification', async () => {
  const slug = 'lifecycle'
  const path = '/' + slug
  assert.match(await html(path, 404), /noindex|This page could not be found/)
  pages.set(slug, 'Initial copy')
  await invalidate([pageTag(slug)])
  assert.match(await html(path), /Initial copy/)

  pages.set(slug, 'Edited copy')
  assert.match(await html(path), /Initial copy/)
  await invalidate([pageTag(7), pageTag(slug)])
  assert.match(await html(path), /Edited copy/)

  pages.delete(slug)
  await invalidate([pageTag(7), pageTag(slug)])
  const removed = await html(path, 404)
  assert.doesNotMatch(removed, /Edited copy/)
  assert.match(removed, /noindex|This page could not be found/)
})

test('discovery returns a temporary error instead of caching an incomplete directory', async () => {
  for (const file of ['/sitemap.xml', '/llms.txt']) {
    discoveryOffline = true
    const failure = await fetch(base + file)
    assert.equal(failure.status, 503)
    assert.equal(failure.headers.get('cache-control'), 'no-store')
    discoveryOffline = false
    assert.equal((await fetch(base + file)).status, 200)
  }
})

test('an in-flight response cannot restore a withdrawn page or an obsolete 404', async () => {
  for (const withdraw of [true, false]) {
    const slug = withdraw ? 'slow-live' : 'slow-miss'
    const path = '/zh/' + slug
    if (withdraw) pages.set(slug, 'Old copy')
    const delay = { started: Promise.withResolvers(), resume: Promise.withResolvers() }
    delayed.set(slug, delay)
    const pending = html(path, withdraw ? 200 : 404)
    try {
      await Promise.race([
        delay.started.promise,
        pending.then(() => assert.fail('Expected a suspended lookup')),
      ])
      if (withdraw) pages.delete(slug)
      else pages.set(slug, 'New copy')
      generation++
      await invalidate(['pages', pageTag(slug)])
    } finally {
      delay.resume.resolve()
    }
    await pending
    const fresh = await html(path, withdraw ? 404 : 200)
    if (withdraw) assert.doesNotMatch(fresh, /Old copy/)
    else assert.match(fresh, /New copy/)
  }
})

test('a warm cache observes a new revision without receiving a webhook', async () => {
  pages.set('other-node', 'Original')
  assert.match(await html('/zh/other-node'), /Original/)
  pages.set('other-node', 'Replacement')
  generation++
  assert.match(await html('/zh/other-node'), /Replacement/)
  pages.delete('other-node')
  generation++
  await html('/zh/other-node', 404)
})

test('rejects an invalid nested DTO before caching and recovers on the next read', async () => {
  pages.set('bad-block', 'bad-faq')
  await html('/zh/bad-block', 500)
  pages.set('bad-block', 'Valid copy')
  assert.match(await html('/zh/bad-block'), /Valid copy/)
})

test('legacy Chinese DTOs cannot advertise an English translation during a rolling upgrade', async () => {
  legacy = true
  try {
    pages.set('legacy', '原文')
    const page = await html('/en/legacy')
    assert.match(page, /原文/)
    pages.set('legacy', '更新后')
    assert.match(await html('/en/legacy'), /更新后/)
    assert.match(page, /translation pending/)
    assert.match(page, /noindex/)
    assert.ok(page.includes('rel="canonical" href="https://www.example.com/zh/legacy"'))
    assert.doesNotMatch(page, /<link [^>]*hreflang="en"/i)
  } finally {
    legacy = false
  }
})

const category = { id: 12, slug: 'updates', title: 'Updates' }
const card = {
  id: 23,
  title: 'Release',
  slug: 'release',
  cover: null,
  excerpt: null,
  category,
  publishedAt: null,
}
const article = { ...card, seo, html: '<p>Notes</p>', _status: 'published' }

test('article and list caches reject invalid nested structures before the next valid read', async (t) => {
  t.after(() => overrides.clear())
  const detail = '/api/posts/slug/updates/release'
  const path = '/zh/posts/updates/release'
  overrides.set(detail, { ...article, contentLanguage: 'zh' })
  await html(path, 500)
  overrides.set(detail, { ...article, category: { slug: 'updates' } })
  await html(path, 500)
  overrides.set(detail, { ...article, contentLanguage: 'zh', indexableLanguages: ['zh'] })
  assert.match(await html(path), /Notes/)
  overrides.set(detail, article)
  const legacyPost = await html('/en/posts/updates/release')
  assert.match(legacyPost, /translation pending/)
  assert.match(legacyPost, /noindex/)
  assert.ok(
    legacyPost.includes('rel="canonical" href="https://www.example.com/zh/posts/updates/release"'),
  )
  const list = { docs: [card], page: 1, totalDocs: 1, totalPages: 1 }
  overrides.set('/api/posts/list', { ...list, docs: [{ ...card, cover: { url: 'bad' } }] })
  overrides.set('/api/categories/counts', [{ ...category, count: 1 }])
  await html('/zh/posts', 500)
  overrides.set('/api/posts/list', list)
  assert.match(await html('/zh/posts'), /Release/)
  generation++
  overrides.set('/api/categories/counts', [{ ...category, count: -1 }])
  await html('/zh/posts', 500)
  overrides.set('/api/categories/counts', [{ ...category, count: 1 }])
  assert.match(await html('/zh/posts'), /Release/)
})

test('invalid settings, revisions and discovery rows never poison later reads', async (t) => {
  t.after(() => overrides.clear())
  generation++
  pages.set('contracts', 'Good page')
  overrides.set('/api/globals/site-settings/dto', {
    siteName: 'Bad menu',
    navigation: [{ label: 'Broken', href: '/' }],
  })
  const fallback = await html('/zh/contracts')
  assert.doesNotMatch(fallback, /Bad menu/)
  overrides.clear()
  assert.ok((await html('/zh/contracts')).includes(siteName))
  overrides.set('/api/content-revisions', { version: 1, pages: [] })
  await html('/zh/contracts', 500)
  overrides.clear()
  assert.match(await html('/zh/contracts'), /Good page/)
  overrides.set('/api/discovery', {
    entries: [
      { path: '//other.example', titles: { en: 'Unsafe' }, updatedAt: new Date().toISOString() },
    ],
    next: null,
  })
  for (const path of ['/sitemap.xml', '/llms.txt'])
    assert.equal((await fetch(base + path)).status, 503)
  overrides.clear()
  assert.equal((await fetch(base + '/sitemap.xml')).status, 200)
})
