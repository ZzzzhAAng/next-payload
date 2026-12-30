import type { PostgresAdapter } from '@payloadcms/db-postgres'
import type { DatabaseAdapterObj, PayloadRequest } from 'payload'
import { setTimeout as wait } from 'node:timers/promises'

import { advanceRevisions } from './contentRevisions'

const pendingKey = Symbol.for('next-payload.pendingWebTags')
type PendingTags = Map<number | string, Set<string>>

const revalidationEnabled = () => Boolean(process.env.WEB_URL && process.env.REVALIDATE_SECRET)

async function notify(tags: Set<string>) {
  const webURL = process.env.WEB_URL?.replace(/\/+$/, '')
  const secret = process.env.REVALIDATE_SECRET
  if (!webURL || !secret) return

  // Bound the time spent after commit. A notification failure must never fail a saved write.
  for (const delay of [0, 100, 300]) {
    if (delay) await wait(delay)
    try {
      const response = await fetch(`${webURL}/api/revalidate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tags: [...tags] }),
        signal: AbortSignal.timeout(1_000),
      })
      if (response.ok) return
      console.warn(`[revalidate] web app responded with ${response.status}`)
      if (response.status < 500 && response.status !== 429) return
    } catch (error) {
      console.warn('[revalidate] failed to notify the web app', error)
    }
  }
}

/**
 * Payload runs afterChange, afterDelete and afterOperation inside the write transaction.
 * Decorate the adapter's transaction boundary so nested writes share one notification,
 * and readers can see the committed rows before the webhook expires their cached data.
 */
export function withWebRevalidation(
  adapter: DatabaseAdapterObj<PostgresAdapter>,
): DatabaseAdapterObj<PostgresAdapter> {
  return {
    ...adapter,
    init(args) {
      const db = adapter.init(args)
      const pending: PendingTags = new Map()
      const commit = db.commitTransaction.bind(db)
      const rollback = db.rollbackTransaction.bind(db)

      db.commitTransaction = async (transaction) => {
        const id = await transaction
        const tags = pending.get(id)
        pending.delete(id)
        await commit(id)
        if (tags) await notify(tags)
      }
      db.rollbackTransaction = async (transaction) => {
        const id = await transaction
        pending.delete(id)
        await rollback(id)
      }

      return Object.assign(db, { [pendingKey]: pending })
    },
  }
}

export async function revalidateWeb(req: PayloadRequest, tags: string[]): Promise<void> {
  await advanceRevisions(req, tags)
  if (!revalidationEnabled()) return
  const id = await req.transactionID
  if (id == null) return notify(new Set(tags))

  const db = req.payload.db as typeof req.payload.db & { [pendingKey]: PendingTags }
  const pending = db[pendingKey]
  const batch = pending.get(id) ?? new Set<string>()
  for (const tag of tags) batch.add(tag)
  pending.set(id, batch)
}
