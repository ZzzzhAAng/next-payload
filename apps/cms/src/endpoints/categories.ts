import { sql } from '@payloadcms/db-postgres'
import type { CategoryCountDTO } from '@repo/types'
import type { Endpoint, PayloadRequest } from 'payload'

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
      GROUP BY c.id ORDER BY c.sort_order, c.id
    `)
    return Response.json(rows)
  },
}

export async function categoryInUse(req: PayloadRequest, id: number | string) {
  const transaction = await req.transactionID
  const session = transaction == null ? undefined : req.payload.db.sessions?.[transaction]?.db
  // Payload types its per-request transaction handle as unknown.
  const db = (session ?? req.payload.db.drizzle) as Pick<typeof req.payload.db.drizzle, 'execute'>
  // Lock before checking foreign keys. Concurrent inserts cannot acquire a key-share
  // lock and slip between this read and the delete in Payload's transaction.
  await db.execute(sql`SELECT id FROM categories WHERE id = ${id} FOR UPDATE`)
  const { rows } = await db.execute(sql`
    SELECT 1 FROM posts WHERE category_id = ${id}
    UNION ALL SELECT 1 FROM _posts_v WHERE latest AND version_category_id = ${id}
    UNION ALL SELECT 1 FROM pages_blocks_post_list WHERE category_id = ${id}
    UNION ALL SELECT 1 FROM _pages_v_blocks_post_list b
      JOIN _pages_v v ON b._parent_id = v.id WHERE v.latest AND b.category_id = ${id}
    LIMIT 1
  `)
  return rows.length > 0
}
