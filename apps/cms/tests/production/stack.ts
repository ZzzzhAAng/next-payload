/// <reference lib="esnext.disposable" />
import 'dotenv/config'
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { access, cp, mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { getPayload } from 'payload'
import pg from 'pg'

import { testDatabaseURL } from '../helpers/testDatabase'

const host = '127.0.0.1'
const cmsRoot = resolve(import.meta.dirname, '../..')
const webRoot = resolve(cmsRoot, '../web')
const standalone = join(cmsRoot, '.next/standalone/apps/cms')

async function listen(server: Server) {
  server.listen(0, host)
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Expected a TCP port')
  return address.port
}

async function freePort() {
  const server = createServer()
  const port = await listen(server)
  await server[Symbol.asyncDispose]()
  return port
}

// The configured test database only supplies a local connection. All migrations,
// content and credentials belong to the database created by this invocation.
export async function isolatedDatabase(cleanup: AsyncDisposableStack) {
  const url = new URL(testDatabaseURL(process.env.TEST_DATABASE_URL))
  const client = new pg.Client({ connectionString: url.href })
  await client.connect()
  cleanup.defer(() => client.end())

  const name = `publishing_${randomUUID().replaceAll('-', '')}_e2e`
  await client.query(`CREATE DATABASE "${name}"`)
  cleanup.defer(async () => {
    await client.query(`DROP DATABASE "${name}"`)
  })
  url.pathname = '/' + name
  return url.href
}

// Forward the original credentials and request body to the real Web route.
// Record only acknowledgements, so a missed notification cannot pass on TTL alone.
async function observeRevalidation(web: string, cleanup: AsyncDisposableStack) {
  const deliveries: { status: number; tags: string[] }[] = []
  const proxy = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/api/revalidate') return res.writeHead(404).end()
    try {
      let body = ''
      for await (const chunk of req) body += chunk
      const response = await fetch(web + req.url, {
        method: 'POST',
        headers: {
          Authorization: req.headers.authorization ?? '',
          'Content-Type': 'application/json',
        },
        body,
        signal: AbortSignal.timeout(3000),
      })
      const { revalidated } = await response.json()
      deliveries.push({ status: response.status, tags: revalidated ?? [] })
      res.writeHead(response.status).end()
    } catch {
      deliveries.push({ status: 502, tags: [] })
      res.writeHead(502).end()
    }
  })
  const port = await listen(proxy)
  cleanup.use(proxy)
  return { deliveries, url: `http://${host}:${port}` }
}

async function startServer(
  cleanup: AsyncDisposableStack,
  cwd: string,
  args: string[],
  port: number,
  probe: string,
  env: NodeJS.ProcessEnv = process.env,
) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...env, HOSTNAME: host, PORT: String(port) },
    stdio: 'inherit',
  })
  const exited = once(child, 'exit')
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    child.kill('SIGTERM')
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000)
    try {
      await exited
    } finally {
      clearTimeout(timer)
    }
  }
  cleanup.defer(stop)

  const deadline = Date.now() + 45_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null)
      throw new Error(`Server exited: ${cwd}`)
    const response = await fetch(probe, { signal: AbortSignal.timeout(3000) }).catch(() => null)
    await response?.body?.cancel()
    if (response?.ok) return stop
    await delay(150)
  }
  throw new Error(`Server did not become ready: ${probe}`)
}

export async function startStack(cleanup: AsyncDisposableStack) {
  if (process.env.NODE_ENV !== 'production') throw new Error('Run via test:publishing')
  await access(join(standalone, 'server.js'))
  await access(join(webRoot, '.next/BUILD_ID'))
  await cp(join(cmsRoot, '.next/static'), join(standalone, '.next/static'), { recursive: true })

  const database = await isolatedDatabase(cleanup)
  const media = await mkdtemp(join(tmpdir(), 'publishing-media-'))
  cleanup.defer(() => rm(media, { recursive: true, force: true }))
  const [cmsPort, webPort] = await Promise.all([freePort(), freePort()])
  const web = `http://${host}:${webPort}`
  const cms = `http://${host}:${cmsPort}`
  const observer = await observeRevalidation(web, cleanup)
  Object.assign(process.env, {
    DATABASE_URL: database,
    PAYLOAD_SECRET: randomUUID(),
    PAYLOAD_DROP_DATABASE: 'false',
    CMS_MEDIA_DIR: media,
    MEDIA_ORIGIN: cms,
    PAYLOAD_API_URL: cms + '/api',
    SITE_URL: web,
    WEB_URL: observer.url,
    REVALIDATE_SECRET: randomUUID(),
    NEXT_TELEMETRY_DISABLED: '1',
  })
  // Import only after overriding all development settings. Production disables schema push.
  const { default: config } = await import('../../src/payload.config.js')
  const payload = await getPayload({ config })
  // This adapter clears its schema on destroy but leaves the pg pool open.
  cleanup.defer(() => payload.db.pool.end())
  cleanup.defer(() => payload.destroy())
  await payload.db.migrate()

  const startCMS = () =>
    startServer(cleanup, standalone, ['server.js'], cmsPort, cms + '/api/globals/site-settings/dto')
  const stopCMS = await startCMS()
  const startWeb = async (port: number, api: string) => {
    const origin = `http://${host}:${port}`
    await startServer(
      cleanup,
      webRoot,
      ['node_modules/next/dist/bin/next', 'start', '-H', host, '-p', String(port)],
      port,
      origin + '/',
      { ...process.env, PAYLOAD_API_URL: api },
    )
    return origin
  }
  await startWeb(webPort, cms + '/api')
  // Only the primary instance is wired to the webhook observer.
  const startPeer = async (api = cms + '/api') => startWeb(await freePort(), api)
  const browser = await chromium.launch({ channel: 'chromium' })
  cleanup.defer(() => browser.close())
  const page = await browser.newPage({ baseURL: web })
  page.setDefaultTimeout(10_000)
  const registered = await page.request.post(cms + '/api/users/first-register', {
    data: { email: 'editor@example.com', password: randomUUID() },
  })
  if (!registered.ok()) throw new Error(`Failed to initialize editor: ${registered.status()}`)
  return { cms, web, startPeer, payload, page, deliveries: observer.deliveries, startCMS, stopCMS }
}
