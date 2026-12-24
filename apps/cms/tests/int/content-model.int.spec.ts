import config from '@/payload.config'
import { categoriesDtoEndpoint } from '@/endpoints/categories'
import { toPostDTO, toPostSummaryDTO } from '@/endpoints/dto'
import { navigationDtoEndpoint } from '@/endpoints/navigation'
import { postsBySlugEndpoint, postsListEndpoint } from '@/endpoints/posts'
import type { Category, Navigation, Post } from '@/payload-types'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
let category: Category
let post: Post
let previousNavigationItems: Navigation['items'] = []

const suffix = Date.now()
const categorySlug = `content-model-category-${suffix}`
const postSlug = `content-model-post-${suffix}`
const draftPostSlug = `content-model-draft-${suffix}`

const fakeRequest = (searchParams = new URLSearchParams()): PayloadRequest =>
  ({
    payload,
    user: null,
    routeParams: {},
    searchParams,
    origin: 'http://localhost:3000',
  }) as unknown as PayloadRequest

describe('Posts, categories and navigation', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    previousNavigationItems = (await payload.findGlobal({ slug: 'navigation', depth: 0 })).items ?? []

    category = await payload.create({
      collection: 'categories',
      data: {
        name_zh: '新闻发布',
        name_en: 'News',
        slug: categorySlug,
        description_zh: '新闻发布描述',
        description_en: 'News category description',
      },
    })

    post = await payload.create({
      collection: 'posts',
      data: {
        title_zh: '测试文章',
        title_en: 'Test post',
        slug: postSlug,
        category: category.id,
        _status: 'published',
        excerpt_zh: '中文摘要',
        excerpt_en: 'English excerpt',
        content_zh: [
          { blockType: 'video', mode: 'embed', embedUrl: 'https://example.com/embed/video' },
          { blockType: 'cardGrid', cards: [{ title: '卡片一', description: '卡片描述' }] },
          { blockType: 'stats', items: [{ value: '8M +', label: '总注册用户' }] },
          { blockType: 'testimonial', quote: '非常好的数据', author: '张三', affiliation: '某大学' },
          {
            blockType: 'ctaBanner',
            heading: '联系我们',
            buttonLabel: '提交',
            buttonHref: '/contact',
          },
          { blockType: 'contactForm', heading: '联系我们', buttonLabel: '发送' },
          { blockType: 'postList', category: category.id, limit: 4, heading: '最新动态' },
        ],
        content_en: [{ blockType: 'stats', items: [{ value: '8M +', label: 'Registered users' }] }],
        seo_zh: { title: 'SEO 标题', description: 'SEO 描述', noindex: true },
        seo_en: { title: 'SEO title', description: 'SEO description' },
      },
    })

    await payload.create({
      collection: 'posts',
      data: {
        title_zh: '草稿文章',
        title_en: 'Draft post',
        slug: draftPostSlug,
        category: category.id,
        content_zh: [{ blockType: 'hero', heading: 'Draft hero' }],
      },
      draft: true,
    })
  })

  afterAll(async () => {
    await payload.delete({
      collection: 'posts',
      where: { slug: { in: [postSlug, draftPostSlug] } },
    })
    await payload.delete({ collection: 'categories', where: { slug: { equals: categorySlug } } })
    await payload.updateGlobal({ slug: 'navigation', data: { items: previousNavigationItems } })
  })

  it('publishes a post and fills publishedAt', () => {
    expect(post._status).toBe('published')
    expect(post.publishedAt).toBeTruthy()
  })

  it('maps the new blocks in PostDTO', () => {
    const dto = toPostDTO(post, 'http://localhost:3000')

    expect(dto.title).toEqual({ zh: '测试文章', en: 'Test post' })
    expect(dto.excerpt).toEqual({ zh: '中文摘要', en: 'English excerpt' })
    expect(dto.category?.slug).toBe(categorySlug)
    expect(dto.category?.name).toEqual({ zh: '新闻发布', en: 'News' })
    expect(dto._status).toBe('published')

    const zh = dto.content.zh
    expect(zh.map((block) => block.blockType)).toEqual([
      'video',
      'cardGrid',
      'stats',
      'testimonial',
      'ctaBanner',
      'contactForm',
      'postList',
    ])

    expect(zh[0]).toEqual({
      blockType: 'video',
      mode: 'embed',
      src: 'https://example.com/embed/video',
      poster: null,
      caption: null,
    })
    expect(zh[1]).toMatchObject({
      blockType: 'cardGrid',
      cards: [{ title: '卡片一', description: '卡片描述', icon: null, href: null }],
    })
    expect(zh[2]).toMatchObject({ blockType: 'stats', items: [{ value: '8M +', label: '总注册用户' }] })
    expect(zh[3]).toMatchObject({ blockType: 'testimonial', quote: '非常好的数据', author: '张三' })
    expect(zh[4]).toMatchObject({
      blockType: 'ctaBanner',
      heading: '联系我们',
      buttonLabel: '提交',
      buttonHref: '/contact',
    })
    expect(zh[5]).toMatchObject({ blockType: 'contactForm', heading: '联系我们', buttonLabel: '发送' })
    expect(zh[6]).toEqual({
      blockType: 'postList',
      category: categorySlug,
      limit: 4,
      heading: '最新动态',
    })

    expect(dto.content.en).toHaveLength(1)
    expect(dto.seo.zh).toEqual({
      title: 'SEO 标题',
      description: 'SEO 描述',
      ogImage: null,
      canonical: null,
      noindex: true,
    })
    expect(dto.seo.en.noindex).toBe(false)
  })

  it('returns 404 for an unknown post slug and a DTO for a known one', async () => {
    const missing = await postsBySlugEndpoint.handler({
      payload,
      user: null,
      routeParams: { slug: `missing-${postSlug}` },
      searchParams: new URLSearchParams(),
      origin: 'http://localhost:3000',
    } as unknown as PayloadRequest)
    expect(missing.status).toBe(404)

    const request = {
      payload,
      user: null,
      routeParams: { slug: postSlug },
      searchParams: new URLSearchParams(),
      origin: 'http://localhost:3000',
    } as unknown as PayloadRequest

    const response = await postsBySlugEndpoint.handler(request)
    expect(response.status).toBe(200)

    const body = await response.json()
    expect(body.slug).toBe(postSlug)
    expect(body.title).toEqual({ zh: '测试文章', en: 'Test post' })
    expect(body.content.zh).toHaveLength(7)
  })

  it('lists published posts by category and hides drafts from anonymous readers', async () => {
    const response = await postsListEndpoint.handler(
      fakeRequest(new URLSearchParams({ category: categorySlug, page: '1' })),
    )

    expect(response.status).toBe(200)
    const body = await response.json()

    expect(body.page).toBe(1)
    expect(body.totalDocs).toBe(1)
    expect(body.docs).toHaveLength(1)
    expect(body.docs[0].slug).toBe(postSlug)
    expect(body.docs[0]).not.toHaveProperty('content')

    const draftResponse = await postsListEndpoint.handler(
      fakeRequest(new URLSearchParams({ category: categorySlug, page: '1' })),
    )
    const draftBody = await draftResponse.json()
    expect(draftBody.docs.map((doc: { slug: string }) => doc.slug)).not.toContain(draftPostSlug)

    const unknownCategory = await postsListEndpoint.handler(
      fakeRequest(new URLSearchParams({ category: `missing-${suffix}` })),
    )
    expect(await unknownCategory.json()).toEqual({
      docs: [],
      page: 1,
      totalPages: 0,
      totalDocs: 0,
    })
  })

  it('summarises posts without content blocks', () => {
    const summary = toPostSummaryDTO(post, 'http://localhost:3000')
    expect(summary).not.toHaveProperty('content')
    expect(summary).not.toHaveProperty('seo')
  })

  it('serves categories with published post counts', async () => {
    const response = await categoriesDtoEndpoint.handler(fakeRequest())
    const body = await response.json()

    const ours = body.find((item: { slug: string }) => item.slug === categorySlug)
    expect(ours).toMatchObject({
      slug: categorySlug,
      name: { zh: '新闻发布', en: 'News' },
      description: { zh: '新闻发布描述', en: 'News category description' },
      count: 1,
    })
  })

  it('serves the navigation DTO including children', async () => {
    await payload.updateGlobal({
      slug: 'navigation',
      data: {
        items: [
          {
            label_zh: '解决方案',
            label_en: 'Solutions',
            href: '/solutions',
            external: false,
            children: [
              { label_zh: '智能体感知', label_en: 'AI agent', href: '/solutions/ai-agent' },
            ],
          },
        ],
      },
    })

    const response = await navigationDtoEndpoint.handler(fakeRequest())
    expect(response.status).toBe(200)

    const body = await response.json()
    expect(body.items).toHaveLength(1)
    expect(body.items[0]).toMatchObject({
      label: { zh: '解决方案', en: 'Solutions' },
      href: '/solutions',
      external: false,
    })
    expect(body.items[0].children[0]).toMatchObject({
      label: { zh: '智能体感知', en: 'AI agent' },
      href: '/solutions/ai-agent',
      children: [],
    })
  })
})
