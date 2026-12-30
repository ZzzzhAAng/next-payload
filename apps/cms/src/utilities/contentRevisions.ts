import { sql } from '@payloadcms/db-postgres'
import type { ContentRevisions } from '@repo/types'
import { randomUUID } from 'node:crypto'
import type { Endpoint, PayloadRequest } from 'payload'
import { requestDatabase } from './database'

type Revisions = Partial<Omit<ContentRevisions, 'version'>>
const key = 'next-payload:content-revisions:v1'

// A slow reader can only fill the namespace it observed before starting the read.
// Merge only affected scopes under a row lock. Rollback also undoes this write.
export async function advanceRevisions(req: PayloadRequest, tags: string[]) {
  const db = await requestDatabase(req)
  const revision = randomUUID()
  const changes: Revisions = {}
  if (tags.some((tag) => tag === 'pages' || tag.startsWith('page:'))) changes.pages = revision
  // Renames and withdrawals affect links embedded in article HTML.
  if (tags.includes('posts') || tags.includes('pages')) changes.posts = revision
  if (tags.includes('site-settings')) changes.settings = revision
  if (!Object.keys(changes).length) return
  await db.execute(sql`
    INSERT INTO payload_kv ("key", data) VALUES (${key}, ${JSON.stringify(changes)}::jsonb)
    ON CONFLICT ("key") DO UPDATE SET data = payload_kv.data || EXCLUDED.data
  `)
}

export const contentRevisions: Endpoint = {
  method: 'get',
  path: '/content-revisions',
  handler: async ({ payload }) => {
    const { rows } = await payload.db.drizzle.execute<{ data: Revisions }>(sql`
      SELECT data FROM payload_kv WHERE "key"=${key}
    `)
    const data = rows[0]?.data
    return Response.json(
      {
        version: 1,
        pages: data?.pages ?? '0',
        posts: data?.posts ?? '0',
        settings: data?.settings ?? '0',
      } satisfies ContentRevisions,
      {
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  },
}
