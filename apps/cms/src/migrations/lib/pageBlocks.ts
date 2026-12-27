import { type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

type DB = MigrateUpArgs['db']

// Freeze the table lists at the corresponding migrations. Nested arrays have
// no _path of their own and remain attached to their existing block IDs.
const original = ['hero', 'rich_text_section', 'media_block']
const addedInStage1 = [
  'video',
  'card_grid',
  'stats',
  'testimonial',
  'cta_banner',
  'contact_form',
  'post_list',
]
const families = [
  { table: 'pages', path: 'content', title: 'title_zh', noindex: 'seo_en_noindex' },
  {
    table: '_pages_v',
    path: 'version.content',
    title: 'version_title_zh',
    noindex: 'version_seo_en_noindex',
  },
]

/** Stage 1 starts with only single-language rows. Reject any unexpected layout. */
export async function moveOriginalBlocks(db: DB, direction: 'up' | 'down') {
  for (const { table, path } of families) {
    const source = direction === 'up' ? path : `${path}_zh`
    const target = direction === 'up' ? `${path}_zh` : path
    const kinds = direction === 'up' ? original : [...original, ...addedInStage1]
    for (const kind of kinds) {
      const name = `${table}_blocks_${kind}`
      const blocks = sql.identifier(name)
      const { rows } = await db.execute(sql`
        SELECT _parent_id, _path FROM ${blocks}
        WHERE ${original.includes(kind) ? sql`_path <> ${source}` : sql`true`} LIMIT 1
      `)
      if (rows.length) {
        throw new Error(`Unexpected ${name} path ${rows[0]._path} for parent ${rows[0]._parent_id}`)
      }
      if (original.includes(kind)) {
        await db.execute(sql`UPDATE ${blocks} SET _path = ${target} WHERE _path = ${source}`)
      }
    }
  }
}

/** Repair databases that ran the old stage 1 and may already have new blocks. */
export async function repairOriginalBlocks(db: DB) {
  for (const { table, path, title, noindex } of families) {
    const blockTable = (kind: string) => sql.identifier(`${table}_blocks_${kind}`)
    const paths = [...original, ...addedInStage1, 'research_list'].map(
      (kind) => sql`SELECT _parent_id, _path FROM ${blockTable(kind)}`,
    )
    // Include old title-only records with a dropped title. Creation time alone
    // is insufficient: a newer bilingual page can have a backdated timestamp.
    const legacy = sql`
      SELECT parent.id,
        bool_or(blocks._path = ${path + '_zh'}) AS has_zh,
        bool_or(blocks._path = ${path + '_en'}) AS has_en
      FROM ${sql.identifier(table)} AS parent
      LEFT JOIN (${sql.join(paths, sql` UNION ALL `)}) AS blocks ON blocks._parent_id = parent.id
      GROUP BY parent.id
      HAVING bool_or(blocks._path = ${path}) OR (
        count(blocks._path) = 0 AND parent.${sql.identifier(title)} IS NULL
        AND parent.created_at <= (
          SELECT min(created_at) FROM payload_migrations WHERE name = '20261224_083405_stage1_content_model'
        )
      )
    `
    // Different block types share the same ordering within each parent.
    const { rows } = await db.execute(sql`
      WITH legacy AS (${legacy}) SELECT id FROM legacy WHERE has_zh ORDER BY id
    `)
    if (rows.length) {
      throw new Error(
        `Conflicting ${path} and ${path}_zh in ${table} IDs: ${rows.map((row) => row.id).join(', ')}`,
      )
    }
    await db.execute(sql`
      WITH legacy AS (${legacy})
      UPDATE ${sql.identifier(table)} SET ${sql.identifier(noindex)} = true
      WHERE ${sql.identifier(noindex)} IS NOT TRUE
        AND id IN (SELECT id FROM legacy WHERE has_en IS NOT TRUE)
    `)
    for (const kind of original) {
      await db.execute(
        sql`UPDATE ${blockTable(kind)} SET _path = ${path + '_zh'} WHERE _path = ${path}`,
      )
    }
  }
}
