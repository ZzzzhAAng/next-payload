#!/usr/bin/env node
/**
 * Capture the public discovery endpoints for review in docs/discovery/.
 *   pnpm --filter @repo/web discovery:snapshot [site-url]
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const base = (
  process.argv[2] ?? process.env.DISCOVERY_BASE_URL ?? process.env.SEO_BASE_URL ?? 'http://localhost:3001'
).replace(/\/+$/, '')

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/discovery')

const targets = [
  ['/sitemap.xml', 'sitemap.initial.xml'],
  ['/llms.txt', 'llms.initial.txt'],
  ['/robots.txt', 'robots.initial.txt'],
]

await mkdir(outDir, { recursive: true })

for (const [urlPath, file] of targets) {
  const response = await fetch(`${base}${urlPath}`)

  if (!response.ok) {
    throw new Error(`${base}${urlPath} responded with ${response.status}`)
  }

  const body = await response.text()
  await writeFile(path.join(outDir, file), body)
  console.log(`wrote docs/discovery/${file} (${Buffer.byteLength(body)} bytes)`)
}
