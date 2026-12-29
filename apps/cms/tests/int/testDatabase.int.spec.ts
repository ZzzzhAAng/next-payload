import { describe, expect, it } from 'vitest'
import { testDatabaseURL } from '../helpers/testDatabase'

describe('test database selection', () => {
  it('accepts local test databases and rejects missing, remote or ambiguous targets', () => {
    const url = 'postgres://user:password@127.0.0.1:5432/payload_test'
    expect(testDatabaseURL(url)).toBe(url)
    for (const invalid of [
      undefined,
      'postgres://localhost:5432/payload',
      'postgres://db.example.com/payload_test',
      'postgres://localhost/payload_test?database=payload',
      'postgres://localhost/payload_test?host=db.example.com',
      'https://localhost/payload_e2e',
    ]) {
      expect(() => testDatabaseURL(invalid)).toThrow()
    }
  })
})
