import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import next from 'next'
import { pageTag } from '@repo/types/page'

// Exercise the built app and its actual Next cache against a controllable CMS.
const pages = new Map()
const requests = []
const previews = []
let siteName = 'Test site'
const cms = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  requests.push(url.pathname)
  res.setHeader('Content-Type', 'application/json')
  if (url.pathname === '/api/globals/site-settings/dto') {
    if (!siteName) return res.writeHead(503).end()
    return res.end(JSON.stringify({ siteName }))
  }
  const slug = decodeURIComponent(url.pathname.slice('/api/pages/slug/'.length))
  if (url.searchParams.get('draft') === 'true') {
    previews.push(req.headers.cookie)
    return res.end(JSON.stringify({
      id: 8, slug, title: 'Draft', _status: 'draft', content: [{ blockType: 'hero', heading: 'Preview copy' }],
    }))
  }
  const heading = pages.get(slug)
  if (heading === 503) return res.writeHead(503).end()
  if (heading === 'invalid-json') return res.end('<html>Unavailable</html>')
  if (!heading) return res.writeHead(404).end()
  res.end(JSON.stringify({
    id: 7, slug, title: heading, _status: 'published', content: [{ blockType: 'hero', heading }],
  }))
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
  const canonical = body.match(/rel="canonical" href="([^"]+)"/)?.[1]
  assert.equal(new URL(canonical).href, 'https://www.example.com/')
  const redirect = await fetch(base + '/home', { redirect: 'manual' })
  assert.equal(redirect.status, 308)
  assert.equal(new URL(redirect.headers.get('location'), base).pathname, '/')
})

test('encodes a Chinese or space-containing slug exactly once', async () => {
  for (const slug of ['关于', 'our team']) {
    pages.set(slug, 'Correct path')
    const path = '/' + encodeURIComponent(slug)
    const body = await html(path + '?source=campaign')
    assert.match(body, /<title>Correct path \| Test site<\/title>/)
    assert.ok(body.includes(`rel="canonical" href="https://www.example.com${path}"`))
    assert.equal(requests.filter((url) => url === '/api/pages/slug' + path).length, 1)
  }
})

test('previews are private, not indexed and forward only the Payload token', async () => {
  const path = '/preview?slug=preview-test'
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
