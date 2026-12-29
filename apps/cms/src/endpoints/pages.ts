import type { Endpoint } from 'payload'

import { getMediaOrigin } from '../utilities/media-origin'
import { toPageDTO } from './dto'

export const pagesBySlugEndpoint: Endpoint = {
  path: '/slug/:slug',
  method: 'get',
  handler: async (req) => {
    const slug = req.routeParams?.slug

    if (typeof slug !== 'string' || !slug) {
      return Response.json({ message: 'Missing slug.' }, { status: 400 })
    }

    const result = await req.payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
      draft: req.searchParams.get('draft') === 'true',
      overrideAccess: false,
      user: req.user,
    })

    const page = result.docs[0]

    if (!page) {
      return Response.json({ message: 'Page not found.' }, { status: 404 })
    }

    return Response.json(toPageDTO(page, getMediaOrigin(req.origin)))
  },
}
