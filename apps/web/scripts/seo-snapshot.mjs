#!/usr/bin/env node
/**
 * Fetches the live SEO/GEO endpoints of a running web app and stores their
 * current output as a baseline snapshot in docs/seo/.
 *
 * These files are for review/diff only — the real `/sitemap.xml`,
 * `/robots.txt` and `/llms.txt` are generated at request time from CMS data
 * (apps/web/src/app/sitemap.ts, robots.ts, llms.txt/route.ts).
 *
 * Usage (with `pnpm dev` running):
 *   pnpm --filter @repo/web seo:snapshot
 *   pnpm --filter @repo/web seo:snapshot https://spatial-verse.com
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const base = (process.argv[2] ?? process.env.SEO_BASE_URL ?? 'http://localhost:3001').replace(
  /\/+$/,
  '',
)

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/seo')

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
  console.log(`wrote docs/seo/${file} (${body.length} bytes)`)
}
