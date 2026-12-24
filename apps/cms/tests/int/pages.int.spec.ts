import config from '@/payload.config'
import type { Page, User } from '@/payload-types'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
let user: User
let draftPage: Page
let publishedPage: Page

const suffix = Date.now()
const draftSlug = `access-test-draft-${suffix}`
const publishedSlug = `access-test-published-${suffix}`

describe('Pages drafts and access', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    user = await payload.create({
      collection: 'users',
      data: {
        email: `pages-access-${suffix}@example.com`,
        password: 'test-password',
      },
    })

    draftPage = await payload.create({
      collection: 'pages',
      data: {
        title_zh: 'Draft page',
        title_en: 'Draft page (EN)',
        slug: draftSlug,
        content_zh: [{ blockType: 'hero', heading: 'Draft hero' }],
      },
      draft: true,
    })

    publishedPage = await payload.create({
      collection: 'pages',
      data: {
        title_zh: 'Published page',
        title_en: 'Published page (EN)',
        slug: publishedSlug,
        _status: 'published',
        content_zh: [{ blockType: 'hero', heading: 'Published hero' }],
      },
    })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'pages', where: { slug: { in: [draftSlug, publishedSlug] } } })
    await payload.delete({ collection: 'users', where: { email: { equals: `pages-access-${suffix}@example.com` } } })
  })

  it('creates the draft with draft status', () => {
    expect(draftPage._status).toBe('draft')
    expect(publishedPage._status).toBe('published')
  })

  it('lets anonymous readers see published pages', async () => {
    const result = await payload.find({
      collection: 'pages',
      where: { slug: { equals: publishedSlug } },
      overrideAccess: false,
      depth: 0,
    })

    expect(result.totalDocs).toBe(1)
  })

  it('hides drafts from anonymous readers', async () => {
    const result = await payload.find({
      collection: 'pages',
      where: { slug: { equals: draftSlug } },
      overrideAccess: false,
      depth: 0,
    })

    expect(result.totalDocs).toBe(0)
  })

  it('does not leak drafts through a draft query without a user', async () => {
    const result = await payload.find({
      collection: 'pages',
      where: { slug: { equals: draftSlug } },
      draft: true,
      overrideAccess: false,
      depth: 0,
    })

    expect(result.totalDocs).toBe(0)
  })

  it('lets authenticated users read drafts', async () => {
    const result = await payload.find({
      collection: 'pages',
      where: { slug: { equals: draftSlug } },
      draft: true,
      user,
      overrideAccess: false,
      depth: 0,
    })

    expect(result.totalDocs).toBe(1)
    expect(result.docs[0]._status).toBe('draft')
  })

  it('exposes site settings publicly', async () => {
    const settings = await payload.findGlobal({
      slug: 'site-settings',
      overrideAccess: false,
      depth: 0,
    })

    expect(settings).toBeDefined()
  })
})
