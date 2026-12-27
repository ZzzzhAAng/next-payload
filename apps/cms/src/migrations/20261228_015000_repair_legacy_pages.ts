import { type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

import { repairOriginalBlocks } from './lib/pageBlocks'

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  await repairOriginalBlocks(db)

  // The original stage 1 dropped these titles. A page and its versions may
  // have different titles, so never infer one from another.
  const { rows } = await db.execute(sql`
    SELECT
      (SELECT count(*) FROM pages
        WHERE nullif(title_zh, '') IS NULL OR nullif(title_en, '') IS NULL) AS pages,
      (SELECT count(*) FROM _pages_v
        WHERE nullif(version_title_zh, '') IS NULL OR nullif(version_title_en, '') IS NULL) AS versions
  `)
  const { pages, versions } = rows[0]
  if (Number(pages) || Number(versions)) {
    payload.logger.warn(
      `Check missing titles (${pages} pages, ${versions} versions, including incomplete drafts). ` +
        'Run apps/cms/scripts/legacy-page-report.sql and see the repository README.md.',
    )
  }
}

export async function down(): Promise<void> {
  // Data-only repair. Moving repaired rows back would hide them again.
  // Stage 1's down migration restores the original paths for a full downgrade.
}
