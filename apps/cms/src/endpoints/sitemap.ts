import type { Endpoint } from 'payload'
import type { SitemapDataDTO, SitemapPageEntryDTO, SitemapPostEntryDTO } from '@repo/types'

/**
 * Minimal published-content index for /sitemap.xml. Mounted at the API root
 * (`GET /api/sitemap-data`) via `payload.config.endpoints`.
 */
export const sitemapDataEndpoint: Endpoint = {
  path: '/sitemap-data',
  method: 'get',
  handler: async (req) => {
    const [pages, posts] = await Promise.all([
      req.payload.find({
        collection: 'pages',
        limit: 1000,
        depth: 0,
        pagination: false,
        overrideAccess: false,
        user: req.user,
        sort: 'updatedAt',
      }),
      req.payload.find({
        collection: 'posts',
        limit: 1000,
        depth: 1,
        pagination: false,
        overrideAccess: false,
        user: req.user,
        sort: 'updatedAt',
      }),
    ])

    const pageEntries: SitemapPageEntryDTO[] = pages.docs.map((page) => ({
      slug: page.slug,
      updatedAt: page.updatedAt,
      noindex: {
        zh: Boolean(page.seo_zh?.noindex),
        en: Boolean(page.seo_en?.noindex),
      },
    }))

    const postEntries: SitemapPostEntryDTO[] = posts.docs.map((post) => ({
      slug: post.slug,
      updatedAt: post.updatedAt,
      noindex: {
        zh: Boolean(post.seo_zh?.noindex),
        en: Boolean(post.seo_en?.noindex),
      },
      category:
        post.category && typeof post.category === 'object' ? (post.category.slug ?? null) : null,
    }))

    return Response.json({ pages: pageEntries, posts: postEntries } satisfies SitemapDataDTO)
  },
}
