import assert from 'node:assert/strict'
import { after, before, beforeEach } from 'node:test'
import { startStack } from './stack'

const cleanup = new AsyncDisposableStack()
export let stack: Awaited<ReturnType<typeof startStack>>

before(async () => {
  stack = await startStack(cleanup)
})
after(() => cleanup.disposeAsync())
beforeEach(() => {
  stack.deliveries.length = 0
})

export function acknowledged(...tags: string[]) {
  const [delivery] = stack.deliveries
  assert.equal(stack.deliveries.length, 1, JSON.stringify(stack.deliveries))
  assert.equal(delivery.status, 200)
  for (const tag of tags) assert.ok(delivery.tags.includes(tag), `Missing tag ${tag}`)
  stack.deliveries.length = 0
}

// No retries or polling for content. The very first HTTP response must be correct.
export async function visit(path: string, status = 200) {
  const response = await stack.page.goto(path)
  assert.equal(response?.status(), status, path)
  return stack.page.locator('main').innerText()
}
