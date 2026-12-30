import { sql } from '@payloadcms/db-postgres'
import { APIError, type PayloadRequest } from 'payload'
import { requestDatabase } from './database'

// Lexical uploads live in JSON, so PostgreSQL cannot acquire a foreign-key
// lock for us. Keep the file present through the same commit as the document.
export async function lockUploads(req: PayloadRequest, editors: unknown[]) {
  const ids = new Set<number>()
  function visit(node: unknown) {
    if (!node || typeof node !== 'object') return
    if ('root' in node) visit(node.root)
    if ('children' in node && Array.isArray(node.children)) node.children.forEach(visit)
    if (
      'type' in node &&
      node.type === 'upload' &&
      'relationTo' in node &&
      node.relationTo === 'media' &&
      'value' in node
    ) {
      const value = node.value
      const id = Number(value && typeof value === 'object' && 'id' in value ? value.id : value)
      if (Number.isSafeInteger(id) && id > 0) ids.add(id)
    }
  }
  editors.forEach(visit)
  if (!ids.size) return
  const db = await requestDatabase(req)
  const { rows } = await db.execute(sql`SELECT id FROM media WHERE id IN (${sql.join(
    [...ids].map((id) => sql`${id}`),
    sql`, `,
  )})
    ORDER BY id FOR KEY SHARE`)
  if (rows.length !== ids.size) throw new APIError('富文本引用的媒体不存在，请重新选择。', 409)
}

export async function protectMedia(req: PayloadRequest, id: string | number) {
  const db = await requestDatabase(req)
  const { rows } = await db.execute<{ filename: string | null }>(
    sql`SELECT filename FROM media WHERE id=${id} FOR UPDATE`,
  )
  if (!rows.length) return
  const filename = rows[0].filename
  // Older content may store root-relative file links or complete video URLs.
  // Never match an unrelated website just because its filename is the same.
  const origins = new Set(['', req.origin, process.env.MEDIA_ORIGIN].filter((v) => v != null))
  const fileURLs = new Set<string>()
  if (filename) {
    for (const origin of origins) {
      const base = origin.replace(/\/$/, '') + '/api/media/file/'
      fileURLs.add(base + filename)
      fileURLs.add(base + encodeURIComponent(filename))
    }
  }
  const links = sql.join(
    [...fileURLs].map((url) => sql`${url}`),
    sql`, `,
  )
  const fileLink = (value: ReturnType<typeof sql>) =>
    fileURLs.size ? sql`split_part(split_part(${value},'?',1),'#',1) IN (${links})` : sql`false`
  const checkEditor = (table: string, column: string) => sql`
    SELECT 1 FROM ${sql.identifier(table)},
      LATERAL jsonb_path_query(${sql.identifier(column)}, '$.** ? (@.type == "upload" || @.type == "link")') AS node
    WHERE (node->>'type'='upload' AND node->>'relationTo'='media'
      AND COALESCE(node#>>'{value,id}',node->>'value')=${String(id)})
      OR (node->>'type'='link' AND ${fileLink(sql`node#>>'{fields,url}'`)})
  `
  // Each table covers both language paths. Include all restorable versions,
  // even when neither the latest draft nor the public document uses the file.
  const checks = [
    sql`SELECT 1 FROM site_settings WHERE ${id} IN (logo_id,share_image_id)`,
    sql`SELECT 1 FROM pages WHERE ${id} IN (seo_image_id,seo_en_image_id)`,
    sql`SELECT 1 FROM _pages_v WHERE ${id} IN (version_seo_image_id,version_seo_en_image_id)`,
    sql`SELECT 1 FROM posts WHERE ${id} IN (cover_id,seo_image_id,seo_en_image_id)`,
    sql`SELECT 1 FROM _posts_v WHERE ${id} IN (version_cover_id,version_seo_image_id,version_seo_en_image_id)`,
    ...['pages_blocks_', '_pages_v_blocks_'].flatMap((prefix) => [
      sql`SELECT 1 FROM ${sql.identifier(prefix + 'hero')} WHERE image_id=${id}`,
      sql`SELECT 1 FROM ${sql.identifier(prefix + 'media_block')} WHERE media_id=${id}`,
      sql`SELECT 1 FROM ${sql.identifier(prefix + 'video')} WHERE poster_id=${id} OR ${fileLink(sql`src`)}`,
      sql`SELECT 1 FROM ${sql.identifier(prefix + 'card_grid_cards')} WHERE image_id=${id} OR ${fileLink(sql`href`)}`,
      sql`SELECT 1 FROM ${sql.identifier(prefix + 'call_to_action')} WHERE ${fileLink(sql`href`)}`,
      checkEditor(prefix + 'rich_text_section', 'rich_text'),
    ]),
    ...['navigation', 'navigation_children', 'footer_links', 'social_links'].map(
      (name) => sql`
      SELECT 1 FROM ${sql.identifier('site_settings_' + name)} WHERE ${fileLink(sql`href`)}
    `,
    ),
    ...['body', 'body_en'].flatMap((column) => [
      checkEditor('posts', column),
      checkEditor('_posts_v', 'version_' + column),
    ]),
  ]
  const result = await db.execute(sql`${sql.join(checks, sql` UNION ALL `)} LIMIT 1`)
  if (result.rows.length)
    throw new APIError('站点设置、页面、文章或历史版本仍在引用该媒体，无法删除。', 409)
}
