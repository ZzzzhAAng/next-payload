import type { CategoryCountDTO, PostDTO, PostListDTO } from '@repo/types'
import { postPath, postsPath, postsPerPage } from '@repo/types/page'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { createLocalReq, initTransaction, killTransaction } from 'payload'
import { stack, acknowledged, visit } from './fixture'
import { linkText } from '../helpers/linkText'

async function category(slug: string) {
  const { id } = await stack.payload.create({
    collection: 'categories',
    data: { title: slug, slug, sortOrder: 0 },
  })
  acknowledged('posts', 'pages')
  return id
}

function article(category: number, slug: string) {
  return {
    title: 'Public article',
    category,
    slug,
    sortOrder: 0,
    excerpt: 'Summary',
    body: {
      root: {
        type: 'root',
        direction: 'ltr' as const,
        format: '' as const,
        version: 1,
        indent: 0,
        children: [
          {
            type: 'paragraph',
            version: 1,
            children: [{ type: 'text', version: 1, text: 'Article body', format: 0 }],
          },
        ],
      },
    },
    _status: 'published' as const,
  }
}

async function read<T>(path: string): Promise<T> {
  const response = await fetch(stack.cms + '/api' + path)
  assert.equal(response.status, 200, path)
  return response.json()
}

async function counts() {
  const data = await read<CategoryCountDTO[]>('/categories/counts')
  return Object.fromEntries(data.map((item) => [item.slug, item.count]))
}

function apiPath(path: string) {
  return '/posts/slug' + path.slice('/posts'.length)
}

async function missing(path: string) {
  const url = stack.cms + '/api' + apiPath(path)
  assert.equal((await fetch(url)).status, 404)
  assert.equal((await stack.page.request.get(url)).status(), 404)
  await visit(path, 404)
}

test('draft isolation, restart, first reads after publishing, renaming, moving and deleting an article', async () => {
  const { page, payload, cms } = stack
  const a = '研究 报告'
  const b = 'press'
  const first = await category(a)
  const second = await category(b)
  const slug = '开源 项目'
  const before = postPath(a, slug)
  const after = postPath(a, 'revised')
  const moved = postPath(b, 'revised')
  const ref = await payload.create({
    collection: 'pages',
    data: {
      slug: 'featured',
      title: 'Selected',
      _status: 'published',
      content: [{ blockType: 'postList', heading: 'Highlights', category: first, limit: 3 }],
    },
  })
  acknowledged('pages')
  const draft = await page.request.post(cms + '/api/posts?draft=true', {
    data: {
      ...article(first, slug),
      title: 'Draft only',
      body: linkText(ref.id).richText,
      _status: 'draft',
    },
  })
  assert.ok(draft.ok(), await draft.text())
  const {
    doc: { id },
  } = await draft.json()
  const url = cms + '/api/posts/' + id
  const update = async (data: object, draft = false) => {
    const response = await page.request.patch(url + (draft ? '?draft=true' : ''), { data })
    assert.ok(response.ok(), await response.text())
    if (draft) assert.equal(stack.deliveries.length, 0)
    else acknowledged('posts')
  }
  assert.equal(stack.deliveries.length, 0)
  await missing(before)
  assert.deepEqual(await counts(), { [a]: 0, [b]: 0 })
  assert.match(await visit('/featured'), /暂无/)
  assert.match(await visit(postsPath(a)), /暂无/)
  assert.match(await visit('/posts'), /暂无/)
  const preview = cms + '/api/posts/preview/' + id
  assert.equal((await fetch(preview)).status, 404)
  const authorized = await page.request.get(preview)
  assert.equal(authorized.status(), 200)
  assert.match(authorized.headers()['cache-control'], /private, no-store/)
  await visit('/preview?type=post&id=' + id)
  await page.getByRole('heading', { name: 'Draft only' }).waitFor()
  assert.match((await page.locator('meta[name=robots]').getAttribute('content')) ?? '', /noindex/)
  await update({
    title: 'Live report',
    _status: 'published',
    seo: { title: 'SEO title', description: 'SEO description', noIndex: true },
  })
  assert.match(await visit(before), /Live report/)
  assert.equal(await page.title(), 'SEO title')
  assert.equal(
    await page.locator('meta[name=description]').getAttribute('content'),
    'SEO description',
  )
  assert.match((await page.locator('meta[name=robots]').getAttribute('content')) ?? '', /noindex/)
  assert.equal(
    await page.getByRole('link', { name: 'Target' }).getAttribute('href'),
    '/zh/featured',
  )
  assert.match(await visit('/featured'), /Live report/)
  assert.match(await visit(postsPath(a)), /Live report/)
  assert.match(await visit('/posts'), /Live report/)
  assert.deepEqual(await counts(), { [a]: 1, [b]: 0 })
  const saved = await read<PostDTO>(apiPath(before))
  assert.ok(saved.publishedAt)
  await stack.stopCMS()
  await stack.startCMS()
  assert.deepEqual(await read<PostDTO>(apiPath(before)), saved)
  const stored = await payload.db.findOne<{ id: number; title: string }>({
    collection: 'posts',
    where: { id: { equals: id } },
  })
  assert.equal(stored?.title, 'Live report')

  await update(
    { title: 'Unreleased edit', slug: 'revised', category: second, _status: 'draft' },
    true,
  )
  assert.equal((await (await page.request.get(preview)).json()).title, 'Unreleased edit')
  assert.equal(
    (await (await page.request.get(cms + '/api' + apiPath(before))).json()).title,
    'Live report',
  )
  assert.deepEqual(await counts(), { [a]: 1, [b]: 0 })
  assert.equal((await read<PostListDTO>('/posts/list')).docs[0].title, 'Live report')
  await missing(after)
  await update({ slug: 'revised', category: first, title: 'Updated report', _status: 'published' })
  await missing(before)
  assert.match(await visit(after), /Updated report/)
  await missing(moved)
  assert.match(await visit(postsPath(b)), /暂无/)
  await update({ category: second, _status: 'published' })
  await missing(after)
  assert.match(await visit(moved), /Updated report/)
  assert.match(await visit(postsPath(a)), /暂无/)
  assert.match(await visit('/featured'), /暂无/)
  assert.match(await visit(postsPath(b)), /Updated report/)
  assert.deepEqual(await counts(), { [a]: 0, [b]: 1 })
  assert.equal(
    await page.locator('nav[aria-label="文章栏目"] a[aria-current=page] span').innerText(),
    '1',
  )
  await update({ _status: 'draft' })
  await missing(moved)
  assert.match(await visit(postsPath(b)), /暂无/)
  assert.deepEqual(await counts(), { [a]: 0, [b]: 0 })
  await update({ _status: 'published' })
  assert.match(await visit(moved), /Updated report/)
  const removed = await page.request.delete(url)
  assert.ok(removed.ok(), await removed.text())
  acknowledged('posts')
  await missing(moved)
  assert.match(await visit('/posts'), /暂无/)
  assert.deepEqual(await counts(), { [a]: 0, [b]: 0 })
})

test('ordered pagination, category rename and protection against deleting a referenced category', async () => {
  const { payload, page, cms } = stack
  const id = await category('archive')
  for (let i = 0; i <= postsPerPage; i++) {
    await payload.create({
      collection: 'posts',
      data: {
        ...article(id, 'story-' + i),
        title: 'Entry ' + i,
        sortOrder: postsPerPage - i,
      },
    })
    acknowledged('posts')
  }
  const list = await read<PostListDTO>('/posts/list?category=archive')
  assert.equal(list.totalDocs, postsPerPage + 1)
  assert.equal(list.totalPages, 2)
  assert.equal(list.docs[0].title, 'Entry ' + postsPerPage)
  assert.equal('html' in list.docs[0], false)
  await visit('/posts/archive')
  assert.equal(await page.locator('main li').count(), postsPerPage)
  await page.getByRole('link', { name: '下一页 →' }).click()
  assert.match(await page.locator('main li').innerText(), /Entry 0/)
  await visit('/posts/archive?page=3', 404)
  await visit('/posts/archive?page=0', 404)
  await visit('/posts/archive/too/many', 404)
  assert.equal((await fetch(cms + '/api/posts/list?limit=51')).status, 400)
  assert.equal((await fetch(cms + '/api/posts/list?page=-1')).status, 400)
  assert.equal((await page.request.delete(cms + '/api/categories/' + id)).status(), 409)
  await visit('/posts/archive/story-0')
  await visit('/posts/library', 404)
  await payload.update({ collection: 'categories', id, data: { slug: 'library' } })
  acknowledged('posts', 'pages')
  await visit('/posts/archive', 404)
  await missing('/posts/archive/story-0')
  assert.match(await visit('/posts/library/story-0'), /Entry 0/)
  assert.match(await visit('/posts/library'), new RegExp('Entry ' + postsPerPage))
})

test('a rolled-back article never reaches a list, category count or detail', async () => {
  const { payload } = stack
  const id = await category('rollback')
  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  try {
    await payload.create({ collection: 'posts', data: article(id, 'invisible'), req })
    assert.equal(stack.deliveries.length, 0)
  } finally {
    await killTransaction(req)
  }
  assert.equal(stack.deliveries.length, 0)
  assert.equal((await counts()).rollback, 0)
  await missing('/posts/rollback/invisible')
  assert.match(await visit('/posts/rollback'), /暂无/)
})

test('a CMS editor can compose the site layout, seven sections, contact form and page metadata', async () => {
  const { page, payload, web, cms } = stack
  const id = await category('events')
  const post = await payload.create({
    collection: 'posts',
    data: { ...article(id, 'workshop'), title: '设计工作坊' },
  })
  acknowledged('posts')
  await visit('/')
  const updated = await page.request.post(cms + '/api/globals/site-settings', {
    data: {
      siteName: '墨石设计',
      description: '城市与空间设计',
      copyright: '© 墨石设计',
      address: '杭州',
      phone: '123456',
      email: 'hello@example.org',
      navigation: [
        { label: '首页', href: '/' },
        { label: '动态', href: '/posts', children: [{ label: '活动', href: '/posts/events' }] },
      ],
      footerLinks: [{ label: '所有文章', href: '/posts' }],
      socialLinks: [{ label: '社区', href: 'https://example.org/community' }],
    },
  })
  assert.ok(updated.ok(), await updated.text())
  acknowledged('site-settings')
  // Use a local silent clip so the test checks decoding without external assets.
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 160
    canvas.height = 90
    const ctx = canvas.getContext('2d')!
    const stream = canvas.captureStream(15)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' })
    const chunks: Blob[] = []
    recorder.ondataavailable = (event) => chunks.push(event.data)
    const done = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve()
    })
    recorder.start()
    for (const color of ['#134e4a', '#0f766e', '#115e59']) {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach((track) => track.stop())
    return [...new Uint8Array(await new Blob(chunks).arrayBuffer())]
  })
  const clip = await payload.create({
    collection: 'media',
    data: { alt: '项目视频' },
    file: {
      name: 'studio.webm',
      data: Buffer.from(bytes),
      mimetype: 'video/webm',
      size: bytes.length,
    },
  })
  const src = new URL(clip.url!, cms).href
  const created = await page.request.post(cms + '/api/pages', {
    data: {
      title: '首页',
      slug: 'home',
      _status: 'published',
      seo: { title: '墨石设计工作室', description: '设计与建造', noIndex: true },
      content: [
        {
          blockType: 'hero',
          heading: '设计与建造',
          subheading: '以研究为起点，探索更好的公共空间。',
        },
        {
          blockType: 'cardGrid',
          heading: '服务范围',
          cards: [
            { title: '空间设计', description: '从概念到落地', href: '/posts/events' },
            { title: '城市更新' },
            { title: '公共艺术' },
          ],
        },
        {
          blockType: 'stats',
          heading: '项目概况',
          items: [
            { label: '完成项目', value: '120+' },
            { label: '合作城市', value: '18' },
          ],
        },
        { blockType: 'postList', heading: '近期活动', category: id, limit: 3 },
        { blockType: 'callToAction', heading: '更多研究', label: '查看文章', href: '/posts' },
        { blockType: 'video', heading: '项目视频', src },
        {
          blockType: 'faq',
          heading: '常见问题',
          items: [{ question: '如何参加？', answer: '请预约。' }],
        },
        { blockType: 'contactForm', heading: '联系我们', recipient: 'contact@example.org' },
      ],
    },
  })
  assert.ok(created.ok(), await created.text())
  acknowledged('pages')
  const content = await visit('/')
  for (const text of ['空间设计', '120+', '设计工作坊', '联系我们'])
    assert.ok(content.includes(text), text)
  assert.equal(await page.title(), '墨石设计工作室')
  assert.equal(await page.locator('meta[name=description]').getAttribute('content'), '设计与建造')
  assert.match((await page.locator('meta[name=robots]').getAttribute('content')) ?? '', /noindex/)
  assert.equal(
    await page.locator('meta[property="og:title"]').getAttribute('content'),
    '墨石设计工作室',
  )
  assert.equal(
    await page.locator('link[rel=canonical]').evaluate((link: HTMLLinkElement) => link.href),
    web + '/zh',
  )
  const video = page.locator('video[controls]')
  assert.equal(await video.getAttribute('src'), src)
  assert.equal(
    await video.evaluate(async (element: HTMLVideoElement) => {
      element.muted = true
      await element.play()
      return element.videoWidth
    }),
    160,
  )
  assert.equal(
    await page.getByRole('link', { name: '设计工作坊', exact: false }).getAttribute('href'),
    postPath('events', post.slug, 'zh'),
  )
  assert.equal(
    await page.getByRole('link', { name: '社区' }).getAttribute('href'),
    'https://example.org/community',
  )
  assert.match(await page.locator('footer').innerText(), /© 墨石设计/)
  await page.getByText('如何参加？').click()
  assert.ok(await page.getByText('请预约。').isVisible())
  await page.setViewportSize({ width: 320, height: 720 })
  await page.locator('header summary').click()
  assert.equal(
    await page.getByRole('link', { name: '活动', exact: true }).getAttribute('href'),
    '/zh/posts/events',
  )
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  )
  const form = page.locator('main form')
  assert.equal(await form.evaluate((f: HTMLFormElement) => f.checkValidity()), false)
  await page.getByLabel('姓名').fill('Lin')
  await page.getByLabel('邮箱').fill('lin@example.com')
  await page.getByLabel('留言').fill('参加活动')
  assert.equal(await form.evaluate((f: HTMLFormElement) => f.checkValidity()), true)
  await page.setViewportSize({ width: 1280, height: 800 })
})

test('cover, logo, default sharing image and article override stay in sync after media edits', async () => {
  const { page, payload } = stack
  const id = await category('gallery')
  const image = async (background: string) => {
    const data = await sharp({ create: { width: 240, height: 120, channels: 3, background } })
      .png()
      .toBuffer()
    return payload.create({
      collection: 'media',
      data: { alt: background },
      file: { data, name: background + '.png', mimetype: 'image/png', size: data.length },
    })
  }
  const primary = await image('teal')
  const override = await image('navy')
  const settings = {
    siteName: 'Studio',
    description: 'Site introduction',
    logo: primary.id,
    shareImage: primary.id,
  }
  await payload.updateGlobal({ slug: 'site-settings', data: settings })
  acknowledged('site-settings')
  const post = await payload.create({
    collection: 'posts',
    data: {
      ...article(id, 'gallery-item'),
      cover: primary.id,
      seo: { image: override.id },
    },
  })
  acknowledged('posts')
  const meta = page.locator('meta[property="og:image"]')
  const path = postPath('gallery', post.slug)
  await visit(postsPath('gallery'))
  assert.match((await meta.getAttribute('content')) ?? '', /teal\.png\?v=/)
  assert.equal(
    await page.locator('meta[name=description]').getAttribute('content'),
    settings.description,
  )
  assert.equal(await page.locator('header img').getAttribute('alt'), 'teal')
  assert.equal(await page.locator('main img').getAttribute('alt'), 'teal')
  await visit(path)
  assert.match((await meta.getAttribute('content')) ?? '', /navy\.png\?v=/)
  assert.equal(await page.locator('article img').getAttribute('alt'), 'teal')
  await payload.update({ collection: 'media', id: primary.id, data: { alt: 'Revised' } })
  acknowledged('pages', 'posts', 'site-settings')
  await visit(path)
  assert.equal(await page.locator('header img').getAttribute('alt'), 'Revised')
  assert.equal(await page.locator('article img').getAttribute('alt'), 'Revised')
  await visit(postsPath('gallery'))
  assert.equal(await page.locator('main img').getAttribute('alt'), 'Revised')
  await assert.rejects(payload.delete({ collection: 'media', id: override.id }), { status: 409 })
  await payload.update({
    collection: 'posts',
    id: post.id,
    data: { _status: 'published', seo: { image: null } },
  })
  acknowledged('posts')
  await assert.rejects(payload.delete({ collection: 'media', id: override.id }), { status: 409 })
  await visit(path)
  assert.match((await meta.getAttribute('content')) ?? '', /teal\.png\?v=/)
})
