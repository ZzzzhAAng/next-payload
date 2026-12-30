import { isPagePath } from '@repo/types/page'
import type { Endpoint } from 'payload'

import { requestedLanguage } from './language'
import { toPageDTO } from './dto'

export const pagesBySlugEndpoint: Endpoint = {
  path: '/slug/:slug',
  method: 'get',
  handler: async (req) => {
    const lang = requestedLanguage(req)
    const slug = req.routeParams?.slug ?? req.searchParams.get('slug')

    if (typeof slug !== 'string' || !slug) {
      return Response.json({ message: 'Missing slug.' }, { status: 400 })
    }

    const draft = req.searchParams.get('draft') === 'true'
    const headers = draft ? { 'Cache-Control': 'private, no-store' } : undefined
    const missing = () => Response.json({ message: 'Page not found.' }, { status: 404, headers })
    if (!isPagePath(slug) || (draft && !req.user)) return missing()

    const result = await req.payload.find({
      collection: 'pages',
      where: {
        slug: { equals: slug },
        ...(!draft && { _status: { equals: 'published' } }),
      },
      limit: 1,
      depth: 1,
      populate: { pages: { slug: true, _status: true } },
      draft,
      overrideAccess: false,
      // Resolve public relations with public permissions, even for a logged-in editor.
      user: draft ? req.user : undefined,
    })

    const page = result.docs[0]
    if (!page) return missing()
    return Response.json(toPageDTO(page, process.env.MEDIA_ORIGIN || req.origin, lang, draft), {
      headers,
    })
  },
}

// Keep path separators out of dynamic API segments, including behind reverse proxies.
export const pagesByPathEndpoint: Endpoint = { ...pagesBySlugEndpoint, path: '/by-path' }
