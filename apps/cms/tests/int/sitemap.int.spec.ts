import config from '@/payload.config'
import { sitemapDataEndpoint } from '@/endpoints/sitemap'
import type { Category } from '@/payload-types'
import type { SitemapDataDTO } from '@repo/types'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
let category: Category

const suffix = Date.now()
const categorySlug = `sitemap-category-${suffix}`
const noindexPageSlug = `sitemap-noindex-${suffix}`
const plainPageSlug = `sitemap-plain-${suffix}`
const draftPageSlug = `sitemap-draft-${suffix}`
const postSlug = `sitemap-post-${suffix}`
const draftPostSlug = `sitemap-draft-post-${suffix}`

const request = () =>
  ({
    payload,
    user: null,
    routeParams: {},
    searchParams: new URLSearchParams(),
    origin: 'http://localhost:3000',
  }) as unknown as PayloadRequest

describe('Sitemap data endpoint', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    category = await payload.create({
      collection: 'categories',
      data: { name_zh: '站点地图栏目', name_en: 'Sitemap', slug: categorySlug },
    })

    await payload.create({
      collection: 'pages',
      data: {
        title_zh: '不进 zh 的页面',
        title_en: 'Noindex page',
        slug: noindexPageSlug,
        _status: 'published',
        seo_zh: { noindex: true },
        seo_en: { noindex: false },
      },
    })

    await payload.create({
      collection: 'pages',
      data: {
        title_zh: '普通页面',
        title_en: 'Plain page',
        slug: plainPageSlug,
        _status: 'published',
      },
    })

    await payload.create({
      collection: 'pages',
      data: {
        title_zh: '草稿页面',
        title_en: 'Draft page',
        slug: draftPageSlug,
      },
      draft: true,
    })

    await payload.create({
      collection: 'posts',
      data: {
        title_zh: '站点地图文章',
        title_en: 'Sitemap post',
        slug: postSlug,
        category: category.id,
        _status: 'published',
        seo_en: { noindex: true },
      },
    })

    await payload.create({
      collection: 'posts',
      data: {
        title_zh: '站点地图草稿',
        title_en: 'Sitemap draft',
        slug: draftPostSlug,
        category: category.id,
      },
      draft: true,
    })
  })

  afterAll(async () => {
    await payload.delete({
      collection: 'posts',
      where: { slug: { in: [postSlug, draftPostSlug] } },
    })
    await payload.delete({
      collection: 'pages',
      where: { slug: { in: [noindexPageSlug, plainPageSlug, draftPageSlug] } },
    })
    await payload.delete({ collection: 'categories', where: { slug: { equals: categorySlug } } })
  })

  it('lists only published pages and posts', async () => {
    const response = await sitemapDataEndpoint.handler(request())
    const body = (await response.json()) as SitemapDataDTO

    expect(body.pages.some((page) => page.slug === noindexPageSlug)).toBe(true)
    expect(body.pages.some((page) => page.slug === plainPageSlug)).toBe(true)
    expect(body.pages.some((page) => page.slug === draftPageSlug)).toBe(false)

    expect(body.posts.some((post) => post.slug === postSlug)).toBe(true)
    expect(body.posts.some((post) => post.slug === draftPostSlug)).toBe(false)
  })

  it('carries the per-locale noindex flags and the post category slug', async () => {
    const response = await sitemapDataEndpoint.handler(request())
    const body = (await response.json()) as SitemapDataDTO

    const noindexPage = body.pages.find((page) => page.slug === noindexPageSlug)
    expect(noindexPage?.noindex).toEqual({ zh: true, en: false })

    const plainPage = body.pages.find((page) => page.slug === plainPageSlug)
    expect(plainPage?.noindex).toEqual({ zh: false, en: false })

    const post = body.posts.find((entry) => entry.slug === postSlug)
    expect(post).toMatchObject({ category: categorySlug, noindex: { zh: false, en: true } })
  })

  it('includes an updatedAt for every entry', async () => {
    const response = await sitemapDataEndpoint.handler(request())
    const body = (await response.json()) as SitemapDataDTO

    for (const entry of [...body.pages, ...body.posts]) {
      expect(Number.isNaN(Date.parse(entry.updatedAt))).toBe(false)
    }
  })
})
