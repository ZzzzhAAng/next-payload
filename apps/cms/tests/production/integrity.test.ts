/// <reference lib="es2024.promise" />
import { test } from 'node:test'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { revisionsSchema } from '@repo/types/schema'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { acknowledged, stack, visit } from './fixture'

const hero = (heading: string) => [{ blockType: 'hero' as const, heading }]
const published = { _status: 'published' as const }
const draft = { _status: 'draft' as const }

test('page preview identifies each draft by ID when slugs collide', async () => {
  const { payload, cms, page } = stack
  const first = await payload.create({
    collection: 'pages',
    data: { slug: 'one', title: 'One', content: hero('One'), ...published },
  })
  const second = await payload.create({
    collection: 'pages',
    data: { slug: 'two', title: 'Two', content: hero('Two'), ...published },
  })
  for (const doc of [first, second]) {
    await payload.update({
      collection: 'pages',
      id: doc.id,
      draft: true,
      data: {
        slug: 'two',
        content: hero('Private ' + doc.title),
        titleEn: doc.title,
        contentEn: hero('English ' + doc.title),
        ...draft,
      },
    })
  }
  for (const doc of [first, second]) {
    const api = cms + '/api/pages/preview/' + doc.id
    assert.equal((await fetch(api)).status, 404)
    const editor = await page.request.get(api)
    assert.equal(editor.status(), 200)
    assert.match(editor.headers()['cache-control'], /private, no-store/)
    assert.equal((await editor.json()).id, doc.id)
    assert.match(
      await visit('/zh/preview?type=page&id=' + doc.id),
      new RegExp('Private ' + doc.title),
    )
    assert.match(
      await visit('/en/preview?type=page&id=' + doc.id),
      new RegExp('English ' + doc.title),
    )
  }
  await visit('/zh/preview?slug=two', 404)
  await visit('/zh/preview?type=page&id=' + first.id + '&slug=two', 404)
  await visit('/zh/preview?type=page&id=' + first.id + '&id=' + second.id, 404)
  assert.equal((await page.request.get(cms + '/api/pages/slug/two?draft=true')).status(), 404)
  assert.equal((await page.request.get(cms + '/api/pages/preview/0')).status(), 404)
  assert.equal(await visit('/zh/two'), 'Two')
  const unfinished = await payload.create({
    collection: 'pages',
    draft: true,
    data: { ...draft, content: hero('Unsaved path') },
  })
  assert.match(await visit('/zh/preview?type=page&id=' + unfinished.id), /Unsaved path/)
})

test('old page and post revisions keep their category until explicitly restored', async () => {
  const { payload, cms, page } = stack
  const category = async (slug: string) =>
    (await payload.create({ collection: 'categories', data: { slug, title: slug, sortOrder: 0 } }))
      .id
  const old = await category('before')
  const current = await category('after')
  const catalog = await payload.create({
    collection: 'pages',
    data: {
      slug: 'catalog',
      title: 'Catalog',
      ...published,
      content: [{ blockType: 'postList', heading: 'Before', category: old, limit: 3 }],
    },
  })
  const revision = async (collection: 'pages' | 'posts', id: number) =>
    String(
      (await payload.findVersions({ collection, where: { parent: { equals: id } }, limit: 1 }))
        .docs[0].id,
    )
  const original = await revision('pages', catalog.id)
  const archive = async (archived: boolean) =>
    payload.update({ collection: 'categories', id: old, data: { archived } })
  await assert.rejects(archive(true), { status: 409 })
  await payload.update({
    collection: 'pages',
    id: catalog.id,
    data: { content: hero('New'), ...published },
  })
  const remove = () => page.request.delete(cms + '/api/categories/' + old)
  assert.equal((await remove()).status(), 409)
  const post = await payload.create({
    collection: 'posts',
    data: {
      title: 'Article',
      slug: 'article',
      category: old,
      sortOrder: 0,
      ...published,
      body: {
        root: {
          type: 'root',
          direction: 'ltr',
          format: '' as const,
          indent: 0,
          version: 1,
          children: [
            {
              type: 'paragraph',
              version: 1,
              children: [{ type: 'text', text: 'Body', version: 1, format: 0 }],
            },
          ],
        },
      },
    },
  })
  const postVersion = await revision('posts', post.id)
  await assert.rejects(archive(true), { status: 409 })
  await payload.update({
    collection: 'posts',
    id: post.id,
    data: { category: current, ...published },
  })
  await archive(true)
  assert.equal((await remove()).status(), 409)
  await visit('/en/posts/before', 404)
  assert.equal((await page.request.get(cms + '/api/posts/list?category=before')).status(), 404)
  assert.equal((await fetch(cms + '/api/categories/' + old)).status, 404)
  assert.equal((await page.request.get(cms + '/api/categories/' + old)).status(), 200)
  assert.ok(
    !(await (await fetch(cms + '/api/categories/counts')).json()).some(
      (c: { id: number }) => c.id === old,
    ),
  )
  await assert.rejects(payload.restoreVersion({ collection: 'pages', id: original }))
  await assert.rejects(payload.restoreVersion({ collection: 'posts', id: postVersion }))
  await archive(false)
  await payload.restoreVersion({ collection: 'pages', id: original })
  const dto = await (await fetch(cms + '/api/pages/slug/catalog')).json()
  assert.equal(dto.content[0].category.id, old)
  assert.doesNotMatch(await visit('/zh/catalog'), /Article/)
  await payload.restoreVersion({ collection: 'posts', id: postVersion })
  assert.match(await visit('/zh/posts/before/article'), /Article/)
  assert.match(await visit('/zh/catalog'), /Article/)
})

test('referenced media is protected, and pre-existing broken English images fall back consistently', async () => {
  const { payload, cms, page, web } = stack
  const data = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'red' } })
    .png()
    .toBuffer()
  const media = await payload.create({
    collection: 'media',
    data: { alt: 'protected' },
    file: { name: 'protected.png', data, mimetype: 'image/png', size: data.length },
  })
  const doc = await payload.create({
    collection: 'pages',
    data: {
      slug: 'image-only',
      title: '原图',
      titleEn: 'Photo',
      content: hero('中文内容'),
      contentEn: [{ blockType: 'mediaBlock', media: media.id }],
      ...published,
    },
  })
  assert.equal((await page.request.delete(cms + '/api/media/' + media.id)).status(), 409)
  assert.equal((await fetch(new URL(media.url!, cms))).status, 200)
  await visit('/en/image-only')
  assert.ok((await (await fetch(web + '/sitemap.xml')).text()).includes('/en/image-only'))
  assert.equal(await page.locator('main img').count(), 1)
  // Simulate an orphan left by a pre-upgrade database. Never bypass protection outside this disposable stack.
  await payload.db.pool.query(
    "UPDATE pages_blocks_media_block SET media_id=NULL WHERE _parent_id=$1 AND _path='contentEn'",
    [doc.id],
  )
  await payload.update({ collection: 'media', id: media.id, data: { alt: 'Changed' } })
  const html = await visit('/en/image-only')
  assert.match(html, /translation pending/)
  assert.match(html, /中文内容/)
  assert.match((await page.locator('meta[name=robots]').getAttribute('content'))!, /noindex/)
  assert.equal(
    await page.locator('link[rel=canonical]').getAttribute('href'),
    web + '/zh/image-only',
  )
  for (const path of ['/sitemap.xml', '/llms.txt']) {
    const directory = await (await fetch(web + path)).text()
    assert.match(directory, /\/zh\/image-only/)
    assert.doesNotMatch(directory, /\/en\/image-only/)
  }
  assert.equal((await page.request.delete(cms + '/api/media/' + media.id)).status(), 409)
})

test(
  'a second Web process observes committed revisions even if a pre-withdrawal response arrives late',
  { timeout: 30000 },
  async () => {
    const { payload, cms, startPeer, deliveries } = stack
    const slug = 'late-publication'
    const revision = async () => {
      const res = await fetch(cms + '/api/content-revisions')
      assert.equal(res.status, 200)
      assert.equal(res.headers.get('cache-control'), 'no-store')
      return revisionsSchema.parse(await res.json())
    }
    const captured = Promise.withResolvers<void>()
    const release = Promise.withResolvers<void>()
    let reads = 0
    await using relay = createServer(async (req, res) => {
      try {
        const result = await fetch(cms + req.url, { signal: AbortSignal.timeout(5000) })
        const body = await result.text()
        if (req.url?.startsWith('/api/pages/slug/' + slug + '?') && ++reads === 1) {
          captured.resolve()
          await release.promise
        }
        res.writeHead(result.status, { 'content-type': 'application/json' }).end(body)
      } catch {
        res.writeHead(502).end()
      }
    })
    relay.listen(0, '127.0.0.1')
    await once(relay, 'listening')
    const address = relay.address()
    assert.ok(address && typeof address === 'object')
    const peer = await startPeer('http://127.0.0.1:' + address.port + '/api')
    const read = () => fetch(peer + '/zh/' + slug, { signal: AbortSignal.timeout(10000) })
    const initial = await revision()
    const doc = await payload.create({
      collection: 'pages',
      data: { slug, title: 'Slow', ...published, content: hero('Published copy') },
    })
    acknowledged('pages')
    const live = await revision()
    assert.notEqual(live.pages, initial.pages)
    assert.notEqual(live.posts, initial.posts)
    assert.equal(live.settings, initial.settings)
    await payload.update({
      collection: 'pages',
      id: doc.id,
      draft: true,
      data: { ...draft, content: hero('Pending') },
    })
    assert.deepEqual(await revision(), live)
    assert.equal(deliveries.length, 0)
    const pending = read()
    try {
      await Promise.race([
        captured.promise,
        pending.then(() => assert.fail('Expected a suspended read')),
      ])
      await payload.update({ collection: 'pages', id: doc.id, data: draft })
      acknowledged('pages')
      assert.notEqual((await revision()).pages, live.pages)
    } finally {
      release.resolve()
    }
    const old = await pending
    assert.equal(old.status, 200)
    assert.match(await old.text(), /Published copy/)
    assert.equal((await read()).status, 404)
    // Webhook delivery is disabled for the local write. Both instances must
    // recover immediately even if one of them cached the preceding 404.
    const secret = process.env.REVALIDATE_SECRET
    try {
      process.env.REVALIDATE_SECRET = ''
      await payload.update({
        collection: 'pages',
        id: doc.id,
        data: { ...published, content: hero('Republished') },
      })
    } finally {
      process.env.REVALIDATE_SECRET = secret
    }
    assert.equal(deliveries.length, 0)
    assert.match(await (await read()).text(), /Republished/)
    assert.match(await visit('/zh/' + slug), /Republished/)
    assert.equal(reads, 3)
  },
)

test('media used only by an English rich-text upload survives edits, restoration and draft saves', async () => {
  const { payload, web, cms } = stack
  const data = Buffer.from('Download')
  const media = await payload.create({
    collection: 'media',
    data: { alt: 'Attachment' },
    file: { name: 'note.txt', data, mimetype: 'text/plain', size: data.length },
  })
  const remove = () => payload.delete({ collection: 'media', id: media.id })
  const { id: category } = await payload.create({
    collection: 'categories',
    data: { slug: 'docs', title: 'Documents', sortOrder: 0 },
  })
  const editor = (child: { type: string; version: number }) => ({
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr' as const,
      indent: 0,
      format: '' as const,
      children: [child],
    },
  })
  const upload = {
    type: 'upload',
    relationTo: 'media',
    value: media.id,
    version: 1,
    fields: {},
    id: 'attachment',
  }
  const paragraph = {
    type: 'paragraph',
    version: 1,
    children: [{ type: 'text', version: 1, text: '阅读说明', format: 0 }],
  }
  const post = await payload.create({
    collection: 'posts',
    data: {
      slug: 'note',
      title: '说明',
      titleEn: 'Instructions',
      category,
      sortOrder: 0,
      body: editor(paragraph),
      bodyEn: editor(upload),
      ...published,
    },
  })
  const path = '/en/posts/docs/note'
  await assert.rejects(remove(), { status: 409 })
  assert.match(await visit(path), /Instructions/)
  assert.ok((await (await fetch(web + '/sitemap.xml')).text()).includes(path))
  const { docs } = await payload.findVersions({
    collection: 'posts',
    where: { parent: { equals: post.id } },
    limit: 1,
  })
  await payload.update({
    collection: 'posts',
    id: post.id,
    data: { bodyEn: editor(paragraph), ...published },
  })
  await assert.rejects(remove(), { status: 409 })
  await payload.restoreVersion({ collection: 'posts', id: String(docs[0].id) })
  const url = cms + '/api/posts/slug/docs/note?lang=en'
  assert.match((await (await fetch(url)).json()).html, /note\.txt/)
  // Reproduce a missing upload ID left in pre-upgrade Lexical JSON.
  const missing = { ...upload, value: media.id + 10000 }
  await payload.db.pool.query('UPDATE posts SET body_en=$1::jsonb WHERE id=$2', [
    JSON.stringify(editor(missing)),
    post.id,
  ])
  await payload.update({ collection: 'media', id: media.id, data: { alt: 'Renamed' } })
  assert.match(await visit(path), /translation pending/)
  assert.match(await visit('/en/posts/docs'), /说明/)
  assert.doesNotMatch(await visit('/en/posts/docs'), /Instructions/)
  assert.ok(!(await (await fetch(web + '/llms.txt')).text()).includes(path))
  await payload.delete({ collection: 'posts', id: post.id })
  const page = await payload.create({
    collection: 'pages',
    draft: true,
    data: { ...draft, contentEn: [{ blockType: 'richTextSection', richText: editor(upload) }] },
  })
  await assert.rejects(remove(), { status: 409 })
  await payload.delete({ collection: 'pages', id: page.id })
  await remove()
})

test('site settings and manually entered CMS media links independently prevent deletion', async () => {
  const { payload, cms } = stack
  const data = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'white' } })
    .png()
    .toBuffer()
  const media = await payload.create({
    collection: 'media',
    data: { alt: 'Site' },
    file: { name: 'logo.png', data, mimetype: 'image/png', size: data.length },
  })
  const remove = () => payload.delete({ collection: 'media', id: media.id })
  const settings = { siteName: 'Example' }
  await payload.updateGlobal({ slug: 'site-settings', data: { ...settings, logo: media.id } })
  await assert.rejects(remove(), { status: 409 })
  await payload.updateGlobal({
    slug: 'site-settings',
    data: { ...settings, logo: null, shareImage: media.id },
  })
  await assert.rejects(remove(), { status: 409 })
  const pathname = new URL(media.url!, cms).pathname
  for (const href of [pathname + '#download', cms + pathname + '?v=1']) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { ...settings, shareImage: null, footerLinks: [{ label: 'Logo', href }] },
    })
    await assert.rejects(remove(), { status: 409 })
  }
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      ...settings,
      footerLinks: [{ label: 'Other site', href: 'https://external.example' + pathname }],
    },
  })
  await remove()
})
