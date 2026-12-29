import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'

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
      await payload.delete({ collection: 'categories', id: categoryId }).catch(() => undefined)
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

  test('missing pages, missing posts and wrong categories return HTTP 404 in both locales', async ({
    page,
  }) => {
    for (const locale of ['zh', 'en']) {
      const root = `${WEB_URL}/${locale}`
      const published = await page.goto(`${root}/news/${slug}`)
      expect(published?.status()).toBe(200)
      for (const path of [
        `no-such-page-${suffix}`,
        `news/no-such-post-${suffix}`,
        `insights/${slug}`,
        `updates/${slug}`,
      ]) {
        const response = await page.goto(`${root}/${path}`)
        expect(response?.status(), `${locale}/${path}`).toBe(404)
        await expect(page.getByRole('heading', { level: 1, name: /404/ })).toBeVisible()
        await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached()
      }
    }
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

  test('media edits refresh pages, post covers and lists without republishing', async ({
    page,
  }) => {
    const pageSlug = `media-${suffix}`
    const file = async (name: string, background: string) => {
      const data = await sharp({ create: { width: 16, height: 16, channels: 3, background } })
        .png()
        .toBuffer()
      return { name, data, size: data.length, mimetype: 'image/png' }
    }
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Original cover' },
      file: await file(`${pageSlug}.png`, 'red'),
    })
    let pageId: number | undefined
    let deleted = false
    try {
      const fixture = await payload.create({
        collection: 'pages',
        data: {
          slug: pageSlug,
          title_zh: '媒体测试',
          title_en: 'Media test',
          content_zh: [{ blockType: 'hero', heading: pageSlug, image: media.id }],
          _status: 'published',
        },
      })
      pageId = fixture.id
      await payload.update({ collection: 'posts', id: postId, data: { coverImage: media.id } })

      const checkCover = async (alt: string | null) => {
        for (const [path, selector, imageSelector] of [
          [pageSlug, 'main', 'img'],
          // Related articles have their own covers inside the detail article.
          [`news/${slug}`, 'main > article', ':scope > img'],
          ['news', `main article:has(a[href="/zh/news/${slug}"])`, 'img'],
        ]) {
          await page.goto(`${WEB_URL}/zh/${path}`)
          const container = page.locator(selector)
          await expect(container).toContainText(path === pageSlug ? pageSlug : updatedTitle)
          const image = container.locator(imageSelector)
          if (alt === null) {
            await expect(image).toHaveCount(0)
          } else {
            await expect(image).toHaveAttribute('alt', alt)
            await image.evaluate((img: HTMLImageElement) => img.decode())
          }
        }
      }

      await checkCover('Original cover')
      await payload.update({ collection: 'media', id: media.id, data: { alt: 'Updated cover' } })
      await checkCover('Updated cover')

      const name = `${pageSlug}-replacement.png`
      const replace = async (background: string) => {
        await payload.update({
          collection: 'media',
          id: media.id,
          data: { alt: 'Updated cover' },
          file: await file(name, background),
          overwriteExistingFiles: true,
        })
        await page.goto(`${WEB_URL}/zh/${pageSlug}`)
        const image = page.locator('main img')
        await expect(image).toHaveAttribute('src', new RegExp(name))
        return image.evaluate(async (img: HTMLImageElement) => {
          await img.decode()
          return img.currentSrc
        })
      }
      const first = await replace('blue')
      expect(await replace('green')).not.toBe(first)

      await payload.delete({ collection: 'media', id: media.id })
      deleted = true
      await checkCover(null)
    } finally {
      if (pageId) await payload.delete({ collection: 'pages', id: pageId })
      if (!deleted) await payload.delete({ collection: 'media', id: media.id })
    }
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
        await payload
          .delete({ collection: 'categories', id: tempCategoryId })
          .catch(() => undefined)
      }
    }
  })
})
