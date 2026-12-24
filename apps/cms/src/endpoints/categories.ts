import type { Endpoint } from 'payload'
import type { CategoryDTO } from '@repo/types'

import { toCategoryDTO } from './dto'

/**
 * Category list with published-post counts. `/dto` keeps the default REST
 * collection route intact for the admin UI.
 */
export const categoriesDtoEndpoint: Endpoint = {
  path: '/dto',
  method: 'get',
  handler: async (req) => {
    const result = await req.payload.find({
      collection: 'categories',
      limit: 100,
      sort: 'createdAt',
      depth: 0,
      overrideAccess: false,
      user: req.user,
      pagination: false,
    })

    const docs: CategoryDTO[] = await Promise.all(
      result.docs.map(async (category) => {
        const count = await req.payload.count({
          collection: 'posts',
          where: { category: { equals: category.id } },
          overrideAccess: false,
          user: req.user,
        })

        return { ...toCategoryDTO(category), count: count.totalDocs }
      }),
    )

    return Response.json(docs)
  },
}
