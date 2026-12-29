import type { Where } from 'payload'
import type { Endpoint } from 'payload'

import { getMediaOrigin } from '../utilities/media-origin'
import { toPostDTO, toPostSummaryDTO } from './dto'

export const postsBySlugEndpoint: Endpoint = {
  path: '/slug/:slug',
  method: 'get',
  handler: async (req) => {
    const slug = req.routeParams?.slug

    if (typeof slug !== 'string' || !slug) {
      return Response.json({ message: 'Missing slug.' }, { status: 400 })
    }

    const result = await req.payload.find({
      collection: 'posts',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
      draft: req.searchParams.get('draft') === 'true',
      overrideAccess: false,
      user: req.user,
    })

    const post = result.docs[0]

    if (!post) {
      return Response.json({ message: 'Post not found.' }, { status: 404 })
    }

    return Response.json(toPostDTO(post, getMediaOrigin(req.origin)))
  },
}

/**
 * Public list endpoint. It lives under `/list` instead of `/` so it does not
 * shadow Payload's default REST list route, which the admin UI relies on.
 */
export const postsListEndpoint: Endpoint = {
  path: '/list',
  method: 'get',
  handler: async (req) => {
    const pageParam = Number.parseInt(req.searchParams.get('page') ?? '1', 10)
    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1
    const limitParam = Number.parseInt(req.searchParams.get('limit') ?? '10', 10)
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 10
    const category = req.searchParams.get('category')

    const where: Where = {}

    if (category) {
      const categoryResult = await req.payload.find({
        collection: 'categories',
        where: { slug: { equals: category } },
        limit: 1,
        depth: 0,
        overrideAccess: false,
        user: req.user,
      })

      const categoryID = categoryResult.docs[0]?.id

      if (!categoryID) {
        return Response.json({ docs: [], page, totalPages: 0, totalDocs: 0 })
      }

      where.category = { equals: categoryID }
    }

    const result = await req.payload.find({
      collection: 'posts',
      where,
      sort: '-publishedAt',
      page,
      limit,
      depth: 2,
      overrideAccess: false,
      user: req.user,
    })

    const mediaOrigin = getMediaOrigin(req.origin)
    return Response.json({
      docs: result.docs.map((post) => toPostSummaryDTO(post, mediaOrigin)),
      page: result.page ?? page,
      totalPages: result.totalPages,
      totalDocs: result.totalDocs,
    })
  },
}
