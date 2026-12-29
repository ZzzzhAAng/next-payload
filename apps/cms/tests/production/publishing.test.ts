import { pagePath, pageTag } from '@repo/types/page'
import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { createLocalReq, initTransaction, killTransaction } from 'payload'
import sharp from 'sharp'

import { linkText } from '../helpers/linkText'
import { startStack } from './stack'

const cleanup = new AsyncDisposableStack()
let stack: Awaited<ReturnType<typeof startStack>>

before(async () => {
  stack = await startStack(cleanup)
})
after(() => cleanup.disposeAsync())
beforeEach(() => {
  stack.deliveries.length = 0
})

function acknowledged(...tags: string[]) {
  const [delivery] = stack.deliveries
  assert.equal(stack.deliveries.length, 1, JSON.stringify(stack.deliveries))
  assert.equal(delivery.status, 200)
  for (const tag of tags) assert.ok(delivery.tags.includes(tag), `Missing tag ${tag}`)
  stack.deliveries.length = 0
}

// No retries or polling for content. The very first HTTP response must be correct.
async function visit(path: string, status = 200) {
  const response = await stack.page.goto(path)
  assert.equal(response?.status(), status, path)
  return stack.page.locator('main').innerText()
}

const published = (title: string) => ({
  title,
  _status: 'published' as const,
  content: [{ blockType: 'hero' as const, heading: title }],
})

test('a real CMS webhook refreshes the empty homepage and site name', async () => {
  const { page, web, cms } = stack
  const unauthorized = await fetch(web + '/api/revalidate', {
    method: 'POST',
    body: JSON.stringify({ tags: ['pages'] }),
  })
  assert.equal(unauthorized.status, 401)
  assert.match(await visit('/'), /还没有首页内容/)
  const settings = await page.request.post(cms + '/api/globals/site-settings', {
    data: { siteName: 'Publishing test' },
  })
  assert.ok(settings.ok(), await settings.text())
  acknowledged('site-settings')
  const created = await page.request.post(cms + '/api/pages', {
    data: { slug: 'home', ...published('Welcome') },
  })
  assert.ok(created.ok(), await created.text())
  acknowledged(pageTag('home'))
  assert.match(await visit('/'), /Welcome/)
  assert.equal(await page.title(), 'Welcome | Publishing test')
  assert.equal(await page.locator('header').innerText(), 'Publishing test')
})

test('preview, publish, edit, rename, withdraw, republish and delete on warm caches', async () => {
  const { cms, page } = stack
  const slug = '初始 页面'
  const oldPath = pagePath(slug)
  const renamed = '新 地址'
  const newPath = pagePath(renamed)
  const draft = await page.request.post(cms + '/api/pages?draft=true', {
    data: { slug, ...published('Private copy'), _status: 'draft' },
  })
  assert.ok(draft.ok(), await draft.text())
  const { doc } = await draft.json()
  const url = cms + '/api/pages/' + doc.id
  const update = async (data: object) => {
    const response = await page.request.patch(url, { data })
    assert.ok(response.ok(), await response.text())
  }
  assert.equal(stack.deliveries.length, 0)
  assert.equal((await page.request.get(cms + '/api/pages/slug' + oldPath)).status(), 404)
  assert.doesNotMatch(await visit(oldPath, 404), /Private copy/)
  await visit('/preview?slug=' + encodeURIComponent(slug))
  await page.getByRole('heading', { name: 'Private copy' }).waitFor()
  assert.match((await page.locator('meta[name="robots"]').getAttribute('content')) ?? '', /noindex/)

  await update(published('First edition'))
  acknowledged(pageTag(slug))
  assert.match(await visit(oldPath), /First edition/)
  const edit = await page.request.patch(url + '?draft=true', {
    data: { ...published('Unreleased'), _status: 'draft' },
  })
  assert.ok(edit.ok(), await edit.text())
  assert.equal(stack.deliveries.length, 0)
  assert.match(await visit(oldPath), /First edition/)
  await update(published('Second edition'))
  acknowledged(pageTag(slug))
  assert.match(await visit(oldPath), /Second edition/)

  await visit(newPath, 404)
  await update({ slug: renamed, _status: 'published' })
  acknowledged(pageTag(slug), pageTag(renamed))
  assert.doesNotMatch(await visit(oldPath, 404), /Second edition/)
  assert.match(await visit(newPath), /Second edition/)
  await update({ _status: 'draft' })
  acknowledged(pageTag(renamed))
  assert.doesNotMatch(await visit(newPath, 404), /Second edition/)
  await update(published('Reissued'))
  acknowledged(pageTag(renamed))
  assert.match(await visit(newPath), /Reissued/)
  const removed = await page.request.delete(url)
  assert.ok(removed.ok(), await removed.text())
  acknowledged(pageTag(renamed))
  assert.doesNotMatch(await visit(newPath, 404), /Reissued/)
})

test('a cached referring page follows a rename and keeps formatted text after withdrawal', async () => {
  const { payload, page } = stack
  const target = await payload.create({
    collection: 'pages',
    data: { slug: 'destination', ...published('Destination') },
  })
  acknowledged(pageTag(target.slug))
  await payload.create({
    collection: 'pages',
    data: { slug: 'source', title: 'Source', _status: 'published', content: [linkText(target.id)] },
  })
  acknowledged(pageTag('source'))
  const link = page.getByRole('link', { name: 'Target' })
  await visit('/source')
  assert.equal(await link.getAttribute('href'), pagePath(target.slug))

  const slug = '新 destination'
  await payload.update({ collection: 'pages', id: target.id, data: { slug, _status: 'published' } })
  acknowledged('pages', pageTag(target.slug), pageTag(slug))
  await visit('/source')
  assert.equal(await link.getAttribute('href'), pagePath(slug))
  await payload.update({ collection: 'pages', id: target.id, data: { _status: 'draft' } })
  acknowledged('pages', pageTag(slug))
  await visit('/source')
  assert.equal(await link.count(), 0)
  assert.equal(await page.locator('main strong').innerText(), 'Target')
})

test('a rolled-back publication sends no notification and leaves no live row', async () => {
  const { payload, cms, deliveries } = stack
  const slug = 'rolled-back'
  await visit('/' + slug, 404)
  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  try {
    await payload.create({ collection: 'pages', data: { slug, ...published('Hidden') }, req })
    assert.equal(deliveries.length, 0)
  } finally {
    await killTransaction(req)
  }
  assert.equal(deliveries.length, 0)
  assert.equal((await fetch(cms + '/api/pages/slug/' + slug)).status, 404)
  assert.doesNotMatch(await visit('/' + slug, 404), /Hidden/)
})

async function imageFile(background: string) {
  const data = await sharp({ create: { width: 128, height: 96, channels: 3, background } })
    .png()
    .toBuffer()
  return { data, name: 'same.png', mimetype: 'image/png', size: data.length }
}

test('same-name replacement refreshes actual optimized pixels, then deletion removes the image', async () => {
  const { payload, page, cms } = stack
  const media = await payload.create({
    collection: 'media',
    data: { alt: 'Original' },
    file: await imageFile('red'),
  })
  await payload.create({
    collection: 'pages',
    data: {
      slug: 'gallery',
      title: 'Gallery',
      _status: 'published',
      content: [{ blockType: 'mediaBlock', media: media.id }],
    },
  })
  acknowledged(pageTag('gallery'))
  const image = page.locator('main img')
  async function readImage(alt: string, channel: 0 | 2) {
    await visit('/gallery')
    assert.equal(await image.getAttribute('alt'), alt)
    const { src, pixels } = await image.evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      return { src: img.currentSrc, pixels: [...ctx.getImageData(0, 0, 1, 1).data] }
    })
    const optimized = new URL(src)
    assert.equal(optimized.pathname, '/_next/image')
    const origin = new URL(optimized.searchParams.get('url')!)
    assert.equal(origin.origin, cms)
    assert.ok(origin.searchParams.get('v'))
    assert.ok(pixels[channel] > 200 && pixels[2 - channel] < 40, 'Unexpected image color')
    return origin
  }

  const original = await readImage('Original', 0)
  await payload.update({ collection: 'media', id: media.id, data: { alt: 'Updated' } })
  acknowledged('pages')
  const updated = await readImage('Updated', 0)
  await payload.update({
    collection: 'media',
    id: media.id,
    data: { alt: 'Updated' },
    file: await imageFile('blue'),
    overwriteExistingFiles: true,
  })
  acknowledged('pages')
  const replacement = await readImage('Updated', 2)
  assert.equal(original.pathname, replacement.pathname)
  assert.notEqual(updated.href, replacement.href)
  await payload.delete({ collection: 'media', id: media.id })
  acknowledged('pages')
  await visit('/gallery')
  assert.equal(await image.count(), 0)
})

test('a cold request during a CMS outage fails with 500 and recovers without republishing', async () => {
  const { payload, stopCMS, startCMS } = stack
  await payload.create({
    collection: 'pages',
    data: { slug: 'recovery', ...published('Back online') },
  })
  acknowledged(pageTag('recovery'))
  await stopCMS()
  try {
    await visit('/recovery', 500)
  } finally {
    await startCMS()
  }
  assert.match(await visit('/recovery'), /Back online/)
  assert.equal(stack.deliveries.length, 0)
})
