import type { PayloadRequest } from 'payload'

// Hooks must use the writer's transaction, including uncommitted nested operations.
export async function requestDatabase(req: PayloadRequest) {
  const id = await req.transactionID
  if (id == null) return req.payload.db.drizzle
  const session = req.payload.db.sessions?.[id]?.db
  if (!session) throw new Error('Missing database transaction')
  return session as Pick<typeof req.payload.db.drizzle, 'execute'>
}
