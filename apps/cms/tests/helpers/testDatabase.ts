import { resolve } from 'node:path'

/** Never let the test runner inherit a developer's ordinary DATABASE_URL. */
export function testDatabaseURL(value: string | undefined) {
  if (!value)
    throw new Error('Set TEST_DATABASE_URL to a dedicated local PostgreSQL test database.')
  const db = new URL(value)
  if (
    !['postgres:', 'postgresql:'].includes(db.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(db.hostname) ||
    !/^\/[\w-]+_(test|e2e)$/.test(db.pathname) ||
    db.search ||
    db.hash
  ) {
    throw new Error(
      'TEST_DATABASE_URL must use a loopback host and a database ending in _test or _e2e, without URL options.',
    )
  }
  return value
}

export function configureTestDatabase() {
  process.env.DATABASE_URL = testDatabaseURL(process.env.TEST_DATABASE_URL)
  process.env.CMS_MEDIA_DIR = resolve(import.meta.dirname, '../../test-results/media')
  process.env.REVALIDATE_SECRET = ''
}
