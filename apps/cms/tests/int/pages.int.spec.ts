import config from '@/payload.config'
import { pagesBySlugEndpoint } from '@/endpoints/pages'
import type { Page, User } from '@/payload-types'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
let user: User
let draftPage: Page
let publishedPage: Page

const suffix = Date.now()
const draftSlug = `access-test-draft-${suffix}`
const publishedSlug = `access-test-published-${suffix}`

function readPage(slug: string, user: User | null, draft = false) {
  return pagesBySlugEndpoint.handler({
    payload,
    user,
    origin: 'http://localhost:3000',
    routeParams: { slug },
    searchParams: new URLSearchParams(draft ? 'draft=true' : ''),
  } as unknown as PayloadRequest)
}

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
        title: 'Draft page',
        slug: draftSlug,
        content: [{ blockType: 'hero', heading: 'Draft hero' }],
      },
      draft: true,
    })

    publishedPage = await payload.create({
      collection: 'pages',
      data: {
        title: 'Published page',
        slug: publishedSlug,
        _status: 'published',
        content: [{ blockType: 'hero', heading: 'Published hero' }],
      },
    })
  })

  afterAll(async () => {
    await payload.delete({
      collection: 'pages',
      where: { slug: { in: [draftSlug, publishedSlug] } },
    })
    if (user) await payload.delete({ collection: 'users', id: user.id })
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

  it('requires an authenticated explicit preview for a never-published page', async () => {
    expect((await readPage(draftSlug, null)).status).toBe(404)
    expect((await readPage(draftSlug, user)).status).toBe(404)
    expect((await readPage(draftSlug, null, true)).status).toBe(404)
    const preview = await readPage(draftSlug, user, true)
    expect(preview.headers.get('cache-control')).toContain('no-store')
    expect(await preview.json()).toMatchObject({ _status: 'draft', title: 'Draft page' })
  })

  it('serves the live version by default, even for an editor with a newer draft', async () => {
    await payload.update({
      collection: 'pages',
      id: publishedPage.id,
      draft: true,
      data: { _status: 'draft', title: 'Working copy' },
    })
    for (const reader of [null, user]) {
      const response = await readPage(publishedSlug, reader)
      expect(await response.json()).toMatchObject({ _status: 'published', title: 'Published page' })
    }
    const response = await readPage(publishedSlug, user, true)
    expect(await response.json()).toMatchObject({ _status: 'draft', title: 'Working copy' })
  })

  it('normalizes missing text fields in an unfinished draft', async () => {
    const slug = `unfinished-${suffix}`
    const unfinished = await payload.create({
      collection: 'pages',
      draft: true,
      data: {
        slug,
        // Payload accepts unfinished nested blocks in drafts. Generated block types
        // describe the required fields of a complete, publishable document.
        content: [{ blockType: 'hero' }, { blockType: 'richTextSection' }] as Page['content'],
      },
    })
    try {
      const response = await readPage(slug, user, true)
      expect(await response.json()).toMatchObject({
        title: '',
        content: [
          { blockType: 'hero', heading: '' },
          { blockType: 'richTextSection', html: '' },
        ],
      })
    } finally {
      await payload.delete({ collection: 'pages', id: unfinished.id })
    }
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
