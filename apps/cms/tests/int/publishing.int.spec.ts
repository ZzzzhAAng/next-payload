// @vitest-environment node
import config from '@/payload.config'
import { isPagePath, isPageSlug, pageTag } from '@repo/types/page'
import { randomUUID } from 'node:crypto'
import {
  commitTransaction,
  createLocalReq,
  getPayload,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from 'payload'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

let payload: Payload
const ids = new Set<number>()
const notifications: string[][] = []
const send = vi.fn<typeof fetch>()

async function publish(slug: string, req?: PayloadRequest) {
  const page = await payload.create({
    collection: 'pages',
    data: { slug, title: 'Test page', _status: 'published' },
    req,
  })
  ids.add(page.id)
  return page
}

beforeAll(async () => {
  payload = await getPayload({ config })
})

beforeEach(() => {
  vi.stubEnv('WEB_URL', 'http://test.invalid')
  vi.stubEnv('REVALIDATE_SECRET', 'test-only')
  notifications.length = 0
  send.mockReset().mockImplementation(async (_, init) => {
    notifications.push(JSON.parse(String(init?.body)).tags)
    return new Response(null, { status: 200 })
  })
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
    if (url === 'http://test.invalid/api/revalidate') return send(url, init)
    return Promise.resolve(new Response(null, { status: 204 }))
  })
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.stubEnv('WEB_URL', '')
  try {
    if (ids.size) await payload.delete({ collection: 'pages', where: { id: { in: [...ids] } } })
  } finally {
    ids.clear()
    vi.unstubAllEnvs()
  }
})

describe('public page paths', () => {
  it('supports a decoded single segment, including Chinese and internal spaces', () => {
    for (const slug of ['home', '关于我们', 'our team', 'team-2026', 'About_us']) {
      expect(isPageSlug(slug)).toBe(true)
    }
    for (const slug of [
      '',
      'Home',
      ' api',
      'preview',
      'API',
      '_next',
      'favicon.ico',
      '..',
      'a/b',
      'a%2Fb',
      'name?',
      'name#',
      'bad ',
      'x'.repeat(201),
    ]) {
      expect(isPageSlug(slug)).toBe(false)
    }
  })

  it('rejects invalid paths and reserved prefixes before publication', async () => {
    expect(isPagePath('docs/intro')).toBe(true)
    for (const slug of [
      'preview',
      'docs//intro',
      'zh/about',
      'en',
      'robots.txt',
      'SITEMAP.XML',
      'llms.txt',
      'posts/blog',
      'docs/../a',
      'home/intro',
      '/about',
      'abc/',
      'docs/%2F',
      'foo/'.repeat(51) + 'bar',
    ]) {
      await expect(publish(slug)).rejects.toMatchObject({ name: 'ValidationError' })
    }
    expect(send).not.toHaveBeenCalled()
  })
})

describe('post-commit web notifications', () => {
  it('refreshes pages, articles and site settings for media updates and deletes, but not for new uploads or rolled-back edits', async () => {
    const data = Buffer.from('Download')
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Attachment' },
      file: { data, name: `${randomUUID()}.txt`, mimetype: 'text/plain', size: data.length },
    })
    try {
      const req = await createLocalReq({}, payload)
      await initTransaction(req)
      try {
        await payload.update({ collection: 'media', id: media.id, data: { alt: 'Ignored' }, req })
      } finally {
        await killTransaction(req)
      }
      expect(send).not.toHaveBeenCalled()
      await payload.update({ collection: 'media', id: media.id, data: { alt: 'Changed' } })
      expect(notifications).toEqual([['pages', 'posts', 'site-settings']])
    } finally {
      await payload.delete({ collection: 'media', id: media.id })
    }
    expect(notifications).toEqual([
      ['pages', 'posts', 'site-settings'],
      ['pages', 'posts', 'site-settings'],
    ])
  })

  it('keeps ordinary content edits scoped to the edited page', async () => {
    const slug = randomUUID()
    const { id } = await publish(slug)
    await payload.update({
      collection: 'pages',
      id,
      data: { title: 'Updated', _status: 'published' },
    })
    expect(notifications[1]).toEqual([pageTag(id), pageTag(slug)])
  })

  it('batches nested changes and a separate reader sees the committed page at delivery', async () => {
    const slug = randomUUID()
    const req = await createLocalReq({}, payload)
    let visibleTitle: string | undefined
    send.mockImplementationOnce(async () => {
      const result = await payload.find({
        collection: 'pages',
        overrideAccess: false,
        where: { slug: { equals: slug } },
      })
      visibleTitle = result.docs[0]?.title
      return new Response(null, { status: 200 })
    })
    await initTransaction(req)
    try {
      const page = await publish(slug, req)
      await payload.update({
        collection: 'pages',
        id: page.id,
        data: { title: 'Updated', _status: 'published' },
        req,
      })
      expect(send).not.toHaveBeenCalled()
      await commitTransaction(req)
    } finally {
      await killTransaction(req)
    }
    expect(send).toHaveBeenCalledTimes(1)
    expect(visibleTitle).toBe('Updated')
  })

  it('discards all pending notifications on rollback, including global changes', async () => {
    const req = await createLocalReq({}, payload)
    await initTransaction(req)
    try {
      await publish(randomUUID(), req)
      await payload.updateGlobal({ slug: 'site-settings', data: { siteName: 'Rolled back' }, req })
    } finally {
      await killTransaction(req)
    }
    expect(send).not.toHaveBeenCalled()
  })

  it('skips drafts and invalidates the real old slug, new slug and id when published', async () => {
    const first = '原文 ' + randomUUID()
    const last = '新页面 ' + randomUUID()
    const { id } = await publish(first)
    expect(notifications).toEqual([[pageTag(id), pageTag(first), 'pages']])
    await payload.update({
      collection: 'pages',
      id,
      draft: true,
      data: { _status: 'draft', slug: last },
    })
    expect(send).toHaveBeenCalledTimes(1)
    await payload.update({ collection: 'pages', id, data: { _status: 'published', slug: last } })
    expect(notifications[1]).toEqual([pageTag(id), pageTag(first), pageTag(last), 'pages'])
    await payload.delete({ collection: 'pages', id })
    expect(notifications[2]).toEqual([pageTag(id), pageTag(last), 'pages'])
  })

  it('distinguishes an unpublished page from saving a draft on a live page', async () => {
    const slug = randomUUID()
    const { id } = await publish(slug)
    await payload.update({
      collection: 'pages',
      id,
      draft: true,
      data: { _status: 'draft', title: 'New draft' },
    })
    expect(send).toHaveBeenCalledTimes(1)
    await payload.update({ collection: 'pages', id, data: { _status: 'draft' } })
    expect(notifications[1]).toEqual([pageTag(id), pageTag(slug), 'pages'])
  })

  it('retries transient webhook failures until the notification succeeds', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    send
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
    const { id } = await publish(randomUUID())
    expect(send).toHaveBeenCalledTimes(3)
    expect(notifications[0]).toContain(pageTag(id))
  })

  it('keeps the committed page if all three delivery attempts fail', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    send.mockRejectedValue(new Error('Web offline'))
    const slug = randomUUID()
    const { id } = await publish(slug)
    expect(send).toHaveBeenCalledTimes(3)
    const saved = await payload.findByID({ collection: 'pages', id, overrideAccess: false })
    expect(saved.slug).toBe(slug)
  })
})
