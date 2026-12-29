import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import { configureTestDatabase } from './testDatabase'

export async function seedTestUser() {
  configureTestDatabase()
  const { default: config } = await import('../../src/payload.config.js')
  const payload = await getPayload({ config })
  const user = { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() }
  const { id } = await payload.create({ collection: 'users', data: user })

  return {
    user,
    cleanup: async () => {
      await payload.delete({ collection: 'users', id })
    },
  }
}
