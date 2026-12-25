import config from '@/payload.config'
import { categoriesDtoEndpoint } from '@/endpoints/categories'
import { navigationDtoEndpoint } from '@/endpoints/navigation'
import { pagesBySlugEndpoint } from '@/endpoints/pages'
import { postsBySlugEndpoint, postsListEndpoint } from '@/endpoints/posts'
import { siteSettingsDTOEndpoint } from '@/endpoints/siteSettings'
import { sitemapDataEndpoint } from '@/endpoints/sitemap'
import type { Category, Navigation } from '@/payload-types'
import type {
  CategoryDTO,
  MediaDTO,
  MenuItemDTO,
  NavigationDTO,
  PageDTO,
  PostDTO,
  PostListDTO,
  PostSummaryDTO,
  SeoDTO,
  SiteSettingsDTO,
  SitemapDataDTO,
  SitemapPageEntryDTO,
  SitemapPostEntryDTO,
  SocialLinksDTO,
} from '@repo/types'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, describe, expect, expectTypeOf, it } from 'vitest'

/**
 * Contract tests: every DTO endpoint's JSON is checked against the shape that
 * `@repo/types` declares. The key lists below are tied to the TypeScript
 * types with `expectTypeOf` (compile time), so adding a field to a DTO
 * without updating the endpoint fails typecheck, and an endpoint emitting an
 * extra / missing field fails the runtime assertions.
 */

const PAGE_KEYS = ['id', 'title', 'slug', '_status', 'content', 'seo'] as const
const POST_KEYS = [
  'id',
  'slug',
  'category',
  'title',
  'excerpt',
  'coverImage',
  'content',
  'seo',
  '_status',
  'publishedAt',
  'updatedAt',
] as const
const POST_SUMMARY_KEYS = [
  'id',
  'slug',
  'category',
  'title',
  'excerpt',
  'coverImage',
  'publishedAt',
] as const
const POST_LIST_KEYS = ['docs', 'page', 'totalPages', 'totalDocs'] as const
const CATEGORY_EMBEDDED_KEYS = ['id', 'slug', 'name', 'description'] as const
const CATEGORY_LIST_KEYS = [...CATEGORY_EMBEDDED_KEYS, 'count'] as const
const SEO_KEYS = ['title', 'description', 'ogImage', 'canonical', 'noindex'] as const
const _MEDIA_KEYS = ['url', 'alt', 'width', 'height'] as const
const LOCALIZED_KEYS = ['zh', 'en'] as const
const MENU_ITEM_KEYS = ['id', 'label', 'href', 'external', 'children'] as const
const SITE_SETTINGS_KEYS = [
  'siteName',
  'siteDescription',
  'logoUrl',
  'email',
  'phone',
  'socialLinks',
  'footerCopyright',
] as const
const SOCIAL_LINKS_KEYS = ['twitter', 'linkedin', 'github', 'huggingface'] as const
const SITEMAP_DATA_KEYS = ['pages', 'posts'] as const
const SITEMAP_ENTRY_KEYS = ['slug', 'updatedAt', 'noindex'] as const
const SITEMAP_POST_ENTRY_KEYS = [...SITEMAP_ENTRY_KEYS, 'category'] as const
const NOINDEX_KEYS = ['zh', 'en'] as const

const BLOCK_KEYS = {
  hero: [
    'blockType',
    'heading',
    'subheading',
    'image',
    'label',
    'description',
    'primaryCta',
    'secondaryCta',
  ],
  video: ['blockType', 'mode', 'src', 'poster', 'caption'],
  cardGrid: ['blockType', 'label', 'heading', 'description', 'linkLabel', 'linkHref', 'layout', 'cards'],
  researchList: ['blockType', 'label', 'heading', 'description', 'linkLabel', 'linkHref', 'items'],
  stats: ['blockType', 'items'],
  testimonial: ['blockType', 'quote', 'author', 'affiliation', 'avatar'],
  ctaBanner: [
    'blockType',
    'heading',
    'subheading',
    'buttonLabel',
    'buttonHref',
    'backgroundImage',
  ],
  contactForm: ['blockType', 'heading', 'description', 'buttonLabel'],
  postList: ['blockType', 'category', 'limit', 'heading'],
}

const sorted = (values: readonly string[]) => [...values].sort()

const expectKeys = (value: unknown, expected: readonly string[], label: string) => {
  expect(Object.keys(value as object).sort(), `${label} keys`).toEqual(sorted(expected))
}

let payload: Payload
let category: Category
let previousNavigationItems: Navigation['items'] = []
let pageSlug: string
let postSlug: string

const suffix = Date.now()
const categorySlug = `contract-category-${suffix}`

const requestWith = (extra: Partial<PayloadRequest> = {}): PayloadRequest =>
  ({
    payload,
    user: null,
    routeParams: {},
    searchParams: new URLSearchParams(),
    origin: 'http://localhost:3000',
    ...extra,
  }) as unknown as PayloadRequest

describe('DTO endpoint contract', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    previousNavigationItems = (await payload.findGlobal({ slug: 'navigation', depth: 0 })).items ?? []

    pageSlug = `contract-page-${suffix}`
    postSlug = `contract-post-${suffix}`

    category = await payload.create({
      collection: 'categories',
      data: { name_zh: '契约栏目', name_en: 'Contract', slug: categorySlug },
    })

    await payload.create({
      collection: 'pages',
      data: {
        title_zh: '契约页面',
        title_en: 'Contract page',
        slug: pageSlug,
        _status: 'published',
        content_zh: [
          { blockType: 'hero', heading: 'Hero', subheading: 'Sub' },
          { blockType: 'video', mode: 'embed', embedUrl: 'https://example.com/v', caption: 'cap' },
          {
            blockType: 'cardGrid',
            label: 'Label',
            heading: 'Heading',
            cards: [{ title: 'Card', description: 'Desc', href: '/x' }],
          },
          {
            blockType: 'researchList',
            heading: 'Research',
            items: [{ venue: 'NeurIPS', year: '2025', title: 'Paper' }],
          },
          { blockType: 'stats', items: [{ value: '1', label: 'One' }] },
          { blockType: 'testimonial', quote: 'Q', author: 'A', affiliation: 'Org' },
          {
            blockType: 'ctaBanner',
            heading: 'H',
            buttonLabel: 'Go',
            buttonHref: '/go',
          },
          { blockType: 'contactForm', heading: 'C', buttonLabel: 'Send' },
          { blockType: 'postList', category: category.id, limit: 2, heading: 'Latest' },
        ],
        seo_zh: { title: 'SEO 标题', description: 'SEO 描述' },
      },
    })

    await payload.create({
      collection: 'posts',
      data: {
        title_zh: '契约文章',
        title_en: 'Contract post',
        slug: postSlug,
        category: category.id,
        _status: 'published',
        excerpt_zh: '中文摘要',
        excerpt_en: 'Excerpt',
        content_zh: [{ blockType: 'hero', heading: 'Post hero' }],
        seo_zh: { title: '文章 SEO', noindex: true },
      },
    })

    await payload.updateGlobal({
      slug: 'navigation',
      data: {
        items: [
          {
            label_zh: '导航',
            label_en: 'Nav',
            href: '/x',
            children: [{ label_zh: '子项', label_en: 'Child', href: '/x/y' }],
          },
        ],
      },
    })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'posts', where: { slug: { equals: postSlug } } })
    await payload.delete({ collection: 'pages', where: { slug: { equals: pageSlug } } })
    await payload.delete({
      collection: 'categories',
      where: { slug: { equals: categorySlug } },
    })
    await payload.updateGlobal({ slug: 'navigation', data: { items: previousNavigationItems } })
  })

  it('key lists stay in sync with @repo/types (compile time)', () => {
    expectTypeOf<(typeof PAGE_KEYS)[number]>().toEqualTypeOf<keyof PageDTO>()
    expectTypeOf<(typeof POST_KEYS)[number]>().toEqualTypeOf<keyof PostDTO>()
    expectTypeOf<(typeof POST_SUMMARY_KEYS)[number]>().toEqualTypeOf<keyof PostSummaryDTO>()
    expectTypeOf<(typeof POST_LIST_KEYS)[number]>().toEqualTypeOf<keyof PostListDTO>()
    expectTypeOf<(typeof SEO_KEYS)[number]>().toEqualTypeOf<keyof SeoDTO>()
    expectTypeOf<(typeof _MEDIA_KEYS)[number]>().toEqualTypeOf<keyof MediaDTO>()
    expectTypeOf<(typeof MENU_ITEM_KEYS)[number]>().toEqualTypeOf<keyof MenuItemDTO>()
    expectTypeOf<(typeof SITE_SETTINGS_KEYS)[number]>().toEqualTypeOf<keyof SiteSettingsDTO>()
    expectTypeOf<(typeof SOCIAL_LINKS_KEYS)[number]>().toEqualTypeOf<keyof SocialLinksDTO>()
    expectTypeOf<(typeof SITEMAP_DATA_KEYS)[number]>().toEqualTypeOf<keyof SitemapDataDTO>()
    expectTypeOf<(typeof SITEMAP_ENTRY_KEYS)[number]>().toEqualTypeOf<keyof SitemapPageEntryDTO>()
    expectTypeOf<(typeof SITEMAP_POST_ENTRY_KEYS)[number]>().toEqualTypeOf<keyof SitemapPostEntryDTO>()
    expectTypeOf<(typeof NOINDEX_KEYS)[number]>().toEqualTypeOf<keyof SitemapDataDTO['pages'][number]['noindex']>()
    expectTypeOf<PostSummaryDTO['title']>().toEqualTypeOf<PageDTO['title']>()
    expectTypeOf<(typeof LOCALIZED_KEYS)[number]>().toEqualTypeOf<keyof PageDTO['title']>()
  })

  it('GET /api/pages/slug/:slug matches PageDTO', async () => {
    const response = await pagesBySlugEndpoint.handler(
      requestWith({ routeParams: { slug: pageSlug } }),
    )

    expect(response.status).toBe(200)
    const dto = (await response.json()) as PageDTO

    expectKeys(dto, PAGE_KEYS, 'PageDTO')
    expectKeys(dto.title, LOCALIZED_KEYS, 'PageDTO.title')
    expectKeys(dto.content, LOCALIZED_KEYS, 'PageDTO.content')
    expectKeys(dto.seo, LOCALIZED_KEYS, 'PageDTO.seo')
    expectKeys(dto.seo.zh, SEO_KEYS, 'SeoDTO')

    const blocks = new Map(dto.content.zh.map((block) => [block.blockType, block]))
    for (const [type, keys] of Object.entries(BLOCK_KEYS)) {
      expectKeys(blocks.get(type as keyof typeof BLOCK_KEYS), keys, `${type} block`)
    }

    const video = blocks.get('video') as { src: string }
    expect(video.src).toBe('https://example.com/v')

    const research = blocks.get('researchList') as { items: unknown[] }
    expectKeys(research.items[0], ['venue', 'year', 'title', 'image', 'href'], 'ResearchItemDTO')

    const postList = blocks.get('postList') as { category: string }
    expect(postList.category).toBe(categorySlug)
  })

  it('GET /api/posts/slug/:slug matches PostDTO', async () => {
    const response = await postsBySlugEndpoint.handler(
      requestWith({ routeParams: { slug: postSlug } }),
    )

    expect(response.status).toBe(200)
    const dto = (await response.json()) as PostDTO

    expectKeys(dto, POST_KEYS, 'PostDTO')
    expectKeys(dto.title, LOCALIZED_KEYS, 'PostDTO.title')
    expectKeys(dto.excerpt, LOCALIZED_KEYS, 'PostDTO.excerpt')
    expectKeys(dto.content, LOCALIZED_KEYS, 'PostDTO.content')
    expectKeys(dto.seo, LOCALIZED_KEYS, 'PostDTO.seo')
    expectKeys(dto.seo.zh, SEO_KEYS, 'SeoDTO')
    expectKeys(dto.category, CATEGORY_EMBEDDED_KEYS, 'PostDTO.category')
    expect(dto.seo.zh.noindex).toBe(true)
  })

  it('GET /api/posts/list matches PostListDTO', async () => {
    const response = await postsListEndpoint.handler(
      requestWith({
        searchParams: new URLSearchParams({ category: categorySlug, page: '1', limit: '10' }),
      }),
    )

    expect(response.status).toBe(200)
    const dto = (await response.json()) as PostListDTO

    expectKeys(dto, POST_LIST_KEYS, 'PostListDTO')
    expect(dto.docs.length).toBe(1)
    expectKeys(dto.docs[0], POST_SUMMARY_KEYS, 'PostSummaryDTO')
    expect(dto.docs[0]).not.toHaveProperty('content')
    expect(dto.docs[0]).not.toHaveProperty('seo')
    expectKeys(dto.docs[0].category, CATEGORY_EMBEDDED_KEYS, 'PostSummaryDTO.category')
  })

  it('GET /api/categories/dto matches CategoryDTO[]', async () => {
    const response = await categoriesDtoEndpoint.handler(requestWith())
    const body = (await response.json()) as CategoryDTO[]

    expect(Array.isArray(body)).toBe(true)
    const ours = body.find((item) => item.slug === categorySlug)
    expect(ours).toBeDefined()
    expectKeys(ours, CATEGORY_LIST_KEYS, 'CategoryDTO')
    expectKeys(ours?.name, LOCALIZED_KEYS, 'CategoryDTO.name')
    expectKeys(ours?.description, LOCALIZED_KEYS, 'CategoryDTO.description')
    expect(ours?.count).toBe(1)
  })

  it('GET /api/globals/navigation/dto matches NavigationDTO', async () => {
    const response = await navigationDtoEndpoint.handler(requestWith())
    const body = (await response.json()) as NavigationDTO

    expectKeys(body, ['items'], 'NavigationDTO')
    expectKeys(body.items[0], MENU_ITEM_KEYS, 'MenuItemDTO')
    expectKeys(body.items[0].label, LOCALIZED_KEYS, 'MenuItemDTO.label')
    expect(body.items[0].children).toHaveLength(1)
    expectKeys(body.items[0].children[0], MENU_ITEM_KEYS, 'child MenuItemDTO')
    expect(body.items[0].children[0].children).toEqual([])
  })

  it('GET /api/globals/site-settings/dto matches SiteSettingsDTO', async () => {
    const response = await siteSettingsDTOEndpoint.handler(requestWith())
    const body = (await response.json()) as SiteSettingsDTO

    expectKeys(body, SITE_SETTINGS_KEYS, 'SiteSettingsDTO')
    expectKeys(body.siteName, LOCALIZED_KEYS, 'SiteSettingsDTO.siteName')
    expectKeys(body.siteDescription, LOCALIZED_KEYS, 'SiteSettingsDTO.siteDescription')
    expectKeys(body.footerCopyright, LOCALIZED_KEYS, 'SiteSettingsDTO.footerCopyright')
    expectKeys(body.socialLinks, SOCIAL_LINKS_KEYS, 'SiteSettingsDTO.socialLinks')
  })

  it('GET /api/sitemap-data matches SitemapDataDTO', async () => {
    const response = await sitemapDataEndpoint.handler(requestWith())
    const body = (await response.json()) as SitemapDataDTO

    expectKeys(body, SITEMAP_DATA_KEYS, 'SitemapDataDTO')

    const page = body.pages.find((entry) => entry.slug === pageSlug)
    expect(page).toBeDefined()
    expectKeys(page, SITEMAP_ENTRY_KEYS, 'SitemapPageEntryDTO')
    expectKeys(page?.noindex, NOINDEX_KEYS, 'SitemapPageEntryDTO.noindex')

    const post = body.posts.find((entry) => entry.slug === postSlug)
    expect(post).toBeDefined()
    expectKeys(post, SITEMAP_POST_ENTRY_KEYS, 'SitemapPostEntryDTO')
    expect(post?.category).toBe(categorySlug)
    expect(post?.noindex).toEqual({ zh: true, en: false })
  })
})
