import { isPageSlug, positiveInteger, postsPerPage } from '@repo/types/page'
import type { PostListDTO } from '@repo/types'
import type { Endpoint, PayloadRequest } from 'payload'

import { requestedLanguage } from './language'
import { toPostDTO, toPostCardDTO } from './dto'

const privateHeaders = { 'Cache-Control': 'private, no-store' }
const missing = () => Response.json({ message: 'Post not found.' }, { status: 404 })
const mediaOrigin = (req: PayloadRequest) => process.env.MEDIA_ORIGIN || req.origin

export const postDetail: Endpoint = {
  path: '/slug/:category/:slug',
  method: 'get',
  handler: async (req) => {
    const lang = requestedLanguage(req)
    const { category, slug } = req.routeParams ?? {}
    if (!isPageSlug(category) || !isPageSlug(slug)) return missing()
    const { docs } = await req.payload.find({
      collection: 'posts',
      overrideAccess: false,
      draft: false,
      limit: 1,
      depth: 1,
      where: { slug: { equals: slug }, _status: { equals: 'published' } },
      populate: { pages: { slug: true, _status: true } },
    })
    const post = docs[0]
    if (!post || typeof post.category !== 'object' || post.category?.slug !== category)
      return missing()
    return Response.json(toPostDTO(post, mediaOrigin(req), lang))
  },
}

export const postPreview: Endpoint = {
  path: '/preview/:id',
  method: 'get',
  handler: async (req) => {
    const lang = requestedLanguage(req)
    const id = positiveInteger(req.routeParams?.id)
    const unavailable = () =>
      Response.json({ message: 'Preview unavailable.' }, { status: 404, headers: privateHeaders })
    if (!req.user || !id) return unavailable()
    const post = await req.payload.findByID({
      collection: 'posts',
      id,
      depth: 1,
      draft: true,
      user: req.user,
      overrideAccess: false,
      disableErrors: true,
    })
    if (!post) return unavailable()
    return Response.json(toPostDTO(post, mediaOrigin(req), lang, true), {
      headers: privateHeaders,
    })
  },
}

export const postList: Endpoint = {
  path: '/list',
  method: 'get',
  handler: async (req) => {
    const params = req.searchParams
    const lang = requestedLanguage(req)
    const page = positiveInteger(params.get('page') ?? '1', 1_000_000)
    const limit = positiveInteger(params.get('limit') ?? String(postsPerPage), 50)
    const slug = params.get('category')
    if (!page || !limit || (slug !== null && !isPageSlug(slug))) {
      return Response.json({ message: 'Invalid pagination or category.' }, { status: 400 })
    }
    let categoryId: number | undefined
    if (slug) {
      const { docs } = await req.payload.find({
        collection: 'categories',
        where: { slug: { equals: slug } },
        depth: 0,
        limit: 1,
        overrideAccess: false,
      })
      if (!docs.length) return missing()
      categoryId = docs[0].id
    }
    const result = await req.payload.find({
      collection: 'posts',
      overrideAccess: false,
      draft: false,
      depth: 1,
      where: {
        _status: { equals: 'published' },
        ...(categoryId && { category: { equals: categoryId } }),
      },
      populate: { pages: { slug: true, _status: true } },
      select: {
        title: true,
        ...(lang === 'en' && { titleEn: true, excerptEn: true, bodyEn: true }),
        slug: true,
        category: true,
        excerpt: true,
        cover: true,
        publishedAt: true,
      },
      page,
      limit,
      sort: ['sortOrder', '-publishedAt', '-id'],
    })
    if (page > Math.max(1, result.totalPages)) return missing()
    const data: PostListDTO = {
      docs: result.docs.map((post) => toPostCardDTO(post, mediaOrigin(req), lang)),
      page,
      totalPages: result.totalPages,
      totalDocs: result.totalDocs,
    }
    return Response.json(data)
  },
}
