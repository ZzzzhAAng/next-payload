import { pagesBySlugEndpoint } from '@/endpoints/pages'
import { postsBySlugEndpoint, postsListEndpoint } from '@/endpoints/posts'
import type { PayloadRequest } from 'payload'
import { afterEach, describe, expect, it, vi } from 'vitest'

const image = { url: '/api/media/file/cover.png?v=1798511258059', alt: 'Cover' }
const doc = {
  slug: 'sample',
  coverImage: image,
  content_zh: [{ blockType: 'hero', image }],
  content_en: [{ blockType: 'mediaBlock', media: image }],
  seo_en: { ogImage: image },
}

describe('Public media URLs', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each([
    {
      origin: 'https://0.0.0.0:3000',
      railwayDomain: 'cms.up.railway.app',
      mediaOrigin: undefined,
      expected: 'https://cms.up.railway.app',
    },
    {
      origin: 'http://cms.internal:3000',
      railwayDomain: 'cms.up.railway.app',
      mediaOrigin: 'https://media.example.org/',
      expected: 'https://media.example.org',
    },
    {
      origin: 'http://localhost:3000',
      railwayDomain: undefined,
      mediaOrigin: undefined,
      expected: 'http://localhost:3000',
    },
  ])('serves page, post and list images from $expected', async (env) => {
    vi.stubEnv('MEDIA_ORIGIN', env.mediaOrigin)
    vi.stubEnv('RAILWAY_PUBLIC_DOMAIN', env.railwayDomain)
    const req = {
      origin: env.origin,
      routeParams: { slug: doc.slug },
      searchParams: new URLSearchParams(),
      payload: { find: async () => ({ docs: [doc], totalDocs: 1, totalPages: 1 }) },
    } as unknown as PayloadRequest

    const page = await (await pagesBySlugEndpoint.handler(req)).json()
    const post = await (await postsBySlugEndpoint.handler(req)).json()
    const list = await (await postsListEndpoint.handler(req)).json()
    const url = env.expected + image.url
    expect(page.content.zh[0].image.url).toBe(url)
    expect(page.content.en[0].media.url).toBe(url)
    expect(page.seo.en.ogImage.url).toBe(url)
    expect(post.coverImage.url).toBe(url)
    expect(post.seo.en.ogImage.url).toBe(url)
    expect(list.docs[0].coverImage.url).toBe(url)
  })
})
