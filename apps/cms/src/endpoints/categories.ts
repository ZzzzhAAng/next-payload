import { sql } from '@payloadcms/db-postgres'
import type { CategoryCountDTO } from '@repo/types'
import type { Endpoint } from 'payload'

import { requestedLanguage } from './language'

// Restrict the join to live rows even when the caller is logged in.
// A single aggregate keeps empty categories and avoids a query per category.
export const categoryCounts: Endpoint = {
  path: '/counts',
  method: 'get',
  handler: async (req) => {
    const { payload } = req
    const english = requestedLanguage(req) === 'en'
    const { rows } = await payload.db.drizzle.execute<CategoryCountDTO>(sql`
      SELECT c.id, CASE WHEN ${english} THEN COALESCE(NULLIF(trim(c.title_en), ''), c.title) ELSE c.title END AS title, c.slug, count(p.id)::integer AS count
      FROM categories c LEFT JOIN posts p ON p.category_id = c.id AND p._status = 'published'
      WHERE c.archived IS NOT TRUE
      GROUP BY c.id ORDER BY c.sort_order, c.id
    `)
    return Response.json(rows)
  },
}
