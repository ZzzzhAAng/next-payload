import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3001'
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? WEB_URL).replace(/\/+$/, '')

const suffix = Date.now()
const slug = `e2e-news-${suffix}`
const initialTitle = `E2E 发布闭环 ${suffix}`
const updatedTitle = `E2E 更新后标题 ${suffix}`
const seoTitle = `E2E SEO 标题 ${suffix}`

let payload: Payload
let categoryId: number
let createdCategory = false
let postId: number

test.describe.configure({ mode: 'serial' })

test.describe('Publishing loop', () => {
  test.beforeAll(async () => {
    payload = await getPayload({ config })

    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: 'news' } },
      limit: 1,
      depth: 0,
    })

    if (existing.docs[0]) {
      categoryId = existing.docs[0].id
    } else {
      const category = await payload.create({
        collection: 'categories',
        data: { name_zh: '新闻发布', name_en: 'News', slug: 'news' },
      })
      categoryId = category.id
      createdCategory = true
    }

    const post = await payload.create({
      collection: 'posts',
      data: {
        title_zh: initialTitle,
        title_en: 'E2E publish loop',
        slug,
        category: categoryId,
        content_zh: [{ blockType: 'hero', heading: 'E2E 正文' }],
        content_en: [{ blockType: 'hero', heading: 'E2E body' }],
        seo_zh: { title: seoTitle },
      },
      draft: true,
    })

    postId = post.id
  })

  test.afterAll(async () => {
    await payload.delete({ collection: 'posts', id: postId }).catch(() => undefined)

    if (createdCategory) {
      await payload
        .delete({ collection: 'categories', id: categoryId })
        .catch(() => undefined)
    }
  })

  test('a draft post is not public', async ({ request }) => {
    const list = await request.get(`${WEB_URL}/zh/news`)
    expect(await list.text()).not.toContain(initialTitle)

    const detail = await request.get(`${WEB_URL}/zh/news/${slug}`)
    expect(detail.status()).toBe(404)

    const sitemap = await request.get(`${WEB_URL}/sitemap.xml`)
    expect(await sitemap.text()).not.toContain(slug)

    const llms = await request.get(`${WEB_URL}/llms.txt`)
    const summary = await llms.text()
    expect(summary).not.toContain(initialTitle)
    expect(summary).not.toContain(slug)
  })

  test('switching language keeps the authenticated draft and list query', async ({ page }) => {
    const credentials = { email: `${randomUUID()}@example.com`, password: randomUUID() }
    const editor = await payload.create({ collection: 'users', data: credentials })
    try {
      const { token } = await payload.login({ collection: 'users', data: credentials })
      if (!token) throw new Error('Expected an authenticated editor')
      await page.context().addCookies([{ name: 'payload-token', value: token, url: WEB_URL }])
      const query = `type=post&slug=${slug}`
      await page.goto(`${WEB_URL}/zh/preview?${query}`)
      await expect(page.getByRole('heading', { name: initialTitle })).toBeVisible()
      await page.getByRole('link', { name: 'EN', exact: true }).click()
      await expect(page).toHaveURL(`${WEB_URL}/en/preview?${query}`)
      await expect(page.getByRole('heading', { name: 'E2E publish loop' })).toBeVisible()
    } finally {
      await payload.delete({ collection: 'users', id: editor.id })
    }

    await page.goto(`${WEB_URL}/zh/news?page=2&tag=a&tag=b`)
    await page.getByRole('link', { name: 'EN', exact: true }).click()
    await expect(page).toHaveURL(`${WEB_URL}/en/news?page=2&tag=a&tag=b`)
  })

  test('publishing shows the post in the list, detail, metadata and sitemap', async ({
    page,
    request,
  }) => {
    await payload.update({ collection: 'posts', id: postId, data: { _status: 'published' } })

    await page.goto(`${WEB_URL}/zh/news`)
    await expect(page.getByRole('link', { name: initialTitle, exact: true })).toBeVisible()

    await page.goto(`${WEB_URL}/zh/news/${slug}`)
    await expect(
      page.getByRole('heading', { level: 1, name: initialTitle, exact: true }),
    ).toBeVisible()
    await expect(page).toHaveTitle(seoTitle)

    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(jsonLd.join('')).toContain('NewsArticle')

    const sitemap = await request.get(`${WEB_URL}/sitemap.xml`)
    const xml = await sitemap.text()
    expect(xml).toContain(`/zh/news/${slug}`)
    expect(xml).toContain(`/en/news/${slug}`)
    expect(xml).toContain('hreflang="x-default"')

    const llms = await request.get(`${WEB_URL}/llms.txt`)
    const summary = await llms.text()
    expect(summary).toContain(`- [${initialTitle}](${SITE_URL}/zh/news/${slug})`)
    expect(summary).toContain(`- [E2E publish loop](${SITE_URL}/en/news/${slug})`)
  })

  test('editing the post revalidates the public list and detail', async ({ page }) => {
    await payload.update({ collection: 'posts', id: postId, data: { title_zh: updatedTitle } })

    await page.goto(`${WEB_URL}/zh/news/${slug}`)
    await expect(
      page.getByRole('heading', { level: 1, name: updatedTitle, exact: true }),
    ).toBeVisible()

    await page.goto(`${WEB_URL}/zh/news`)
    await expect(page.getByRole('link', { name: updatedTitle, exact: true })).toBeVisible()
  })

  test('deleting the post removes it from list, detail and sitemap', async ({ request }) => {
    await payload.delete({ collection: 'posts', id: postId })

    const list = await request.get(`${WEB_URL}/zh/news`)
    expect(await list.text()).not.toContain(updatedTitle)

    const detail = await request.get(`${WEB_URL}/zh/news/${slug}`)
    expect(detail.status()).toBe(404)

    const sitemap = await request.get(`${WEB_URL}/sitemap.xml`)
    expect(await sitemap.text()).not.toContain(slug)

    const llms = await request.get(`${WEB_URL}/llms.txt`)
    const summary = await llms.text()
    expect(summary).not.toContain(updatedTitle)
    expect(summary).not.toContain(slug)
  })

  test('a category page shows its posts, or the empty state when there are none', async ({
    page,
  }) => {
    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: 'updates' } },
      limit: 1,
      depth: 0,
    })

    let tempCategoryId: number | null = null
    let categoryId = existing.docs[0]?.id

    if (!categoryId) {
      const category = await payload.create({
        collection: 'categories',
        data: { name_zh: '最新动态', name_en: 'Updates', slug: 'updates' },
      })
      categoryId = category.id
      tempCategoryId = category.id
    }

    try {
      const count = await payload.count({
        collection: 'posts',
        where: { category: { equals: categoryId } },
      })

      await page.goto(`${WEB_URL}/zh/updates`)

      if (count.totalDocs === 0) {
        await expect(page.getByText('暂无内容')).toBeVisible()
      } else {
        await expect(page.locator('article').first()).toBeVisible()
      }
    } finally {
      if (tempCategoryId) {
        await payload.delete({ collection: 'categories', id: tempCategoryId }).catch(() => undefined)
      }
    }
  })

  test('an unknown page slug answers 404', async ({ request }) => {
    const missing = await request.get(`${WEB_URL}/zh/no-such-page-${suffix}`)
    expect(missing.status()).toBe(404)
  })
})
