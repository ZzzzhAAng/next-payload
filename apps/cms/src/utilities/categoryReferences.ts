import { sql } from '@payloadcms/db-postgres'
import { APIError, type PayloadRequest } from 'payload'
import type { Category } from '../payload-types'
import { requestDatabase } from './database'

export async function categoryInUse(
  req: PayloadRequest,
  id: number | string,
  scope: 'live' | 'all',
) {
  const db = await requestDatabase(req)
  // Serialize archival/removal against new and restored publications.
  await db.execute(sql`SELECT id FROM categories WHERE id = ${id} FOR UPDATE`)
  const { rows } = await db.execute(
    scope === 'live'
      ? sql`
        SELECT 1 FROM posts WHERE category_id = ${id} AND _status = 'published'
        UNION ALL SELECT 1 FROM pages_blocks_post_list b
          JOIN pages p ON p.id = b._parent_id WHERE b.category_id = ${id} AND p._status = 'published'
        LIMIT 1
      `
      : sql`
        SELECT 1 FROM posts WHERE category_id = ${id}
        UNION ALL SELECT 1 FROM _posts_v WHERE version_category_id = ${id}
        UNION ALL SELECT 1 FROM pages_blocks_post_list WHERE category_id = ${id}
        UNION ALL SELECT 1 FROM _pages_v_blocks_post_list WHERE category_id = ${id}
        LIMIT 1
      `,
  )
  return rows.length > 0
}

export async function requireActiveCategories(
  req: PayloadRequest,
  values: (Category | number | null | undefined)[],
) {
  const ids = new Set(
    values.filter((v) => v != null).map((v) => Number(typeof v === 'object' ? v.id : v)),
  )
  if (!ids.size) return
  const db = await requestDatabase(req)
  const { rows } = await db.execute(sql`SELECT id FROM categories
    WHERE id IN (${sql.join(
      [...ids].map((id) => sql`${id}`),
      sql`, `,
    )}) AND archived IS NOT TRUE
    ORDER BY id FOR SHARE`)
  if (rows.length !== ids.size)
    throw new APIError('栏目不存在或已归档，请调整关联或先取消归档再发布。', 409)
}
