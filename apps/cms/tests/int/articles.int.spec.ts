// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { createLocalReq, getPayload, initTransaction, killTransaction, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'
import config from '@/payload.config'
import { isSiteLink, postPath } from '@repo/types/page'

let payload: Payload

beforeAll(async () => {
  payload = await getPayload({ config })
})

describe('content and navigation validation', () => {
  it('accepts only site paths and absolute HTTP(S) links', async () => {
    for (const value of [
      '/posts/team?page=2',
      '/关于',
      'https://example.org/path',
      'http://localhost:3001',
    ])
      expect(isSiteLink(value)).toBe(true)
    for (const value of [
      null,
      '',
      '//example.org',
      '/\\example.org',
      'javascript:void(0)',
      'invalid link',
    ])
      expect(isSiteLink(value)).toBe(false)
    expect(postPath('行业 动态', '发布')).toBe(
      '/posts/' + encodeURIComponent('行业 动态') + '/' + encodeURIComponent('发布'),
    )
  })

  it('reserves the article route and refuses invalid category slugs and unsafe links', async () => {
    await expect(
      payload.create({
        collection: 'pages',
        data: { title: 'Collision', slug: 'posts', _status: 'published' },
      }),
    ).rejects.toMatchObject({ name: 'ValidationError' })
    await expect(
      payload.create({
        collection: 'categories',
        data: { title: 'Invalid', slug: 'nested/path', sortOrder: 0 },
      }),
    ).rejects.toMatchObject({ name: 'ValidationError' })
    await expect(
      payload.create({
        collection: 'pages',
        data: {
          title: 'Invalid',
          slug: randomUUID(),
          _status: 'published',
          content: [
            {
              blockType: 'callToAction',
              heading: 'Test',
              label: 'Click',
              href: 'javascript:void(0)',
            },
          ],
        },
      }),
    ).rejects.toMatchObject({ name: 'ValidationError' })
  })

  it('protects draft-only category references and allows deletion after removing them', async () => {
    const { id } = await payload.create({
      collection: 'categories',
      data: { title: 'Draft', slug: randomUUID(), sortOrder: 0 },
    })
    const draft = await payload.create({
      collection: 'posts',
      draft: true,
      data: { title: 'Unfinished', category: id },
    })
    try {
      await expect(payload.delete({ collection: 'categories', id })).rejects.toMatchObject({
        status: 409,
      })
    } finally {
      await payload.delete({ collection: 'posts', id: draft.id })
    }
    await expect(payload.delete({ collection: 'categories', id })).resolves.toMatchObject({ id })
  })

  it('preserves a category referenced only by an older article draft', async () => {
    const { id } = await payload.create({
      collection: 'categories',
      data: { slug: randomUUID(), title: 'Archive', sortOrder: 0 },
    })
    const next = await payload.create({
      collection: 'categories',
      data: { slug: randomUUID(), title: 'Active', sortOrder: 0 },
    })
    const post = await payload.create({
      collection: 'posts',
      draft: true,
      data: { title: 'First', category: next.id, _status: 'draft' },
    })
    try {
      await payload.update({
        collection: 'posts',
        id: post.id,
        draft: true,
        data: { category: id, _status: 'draft' },
      })
      await payload.update({
        collection: 'posts',
        id: post.id,
        draft: true,
        data: { title: 'New', category: next.id, _status: 'draft' },
      })
      await payload.update({ collection: 'categories', id, data: { archived: true } })
      await expect(payload.delete({ collection: 'categories', id })).rejects.toMatchObject({
        status: 409,
      })
    } finally {
      await payload.delete({ collection: 'posts', id: post.id })
      await payload.delete({ collection: 'categories', id })
      await payload.delete({ collection: 'categories', id: next.id })
    }
  })

  it('protects a category linked only from a page section', async () => {
    const { id } = await payload.create({
      collection: 'categories',
      data: { title: 'Category', slug: randomUUID(), sortOrder: 0 },
    })
    const page = await payload.create({
      collection: 'pages',
      data: {
        title: 'List',
        slug: randomUUID(),
        _status: 'published',
        content: [{ blockType: 'postList', heading: 'Latest', category: id, limit: 3 }],
      },
    })
    try {
      await expect(payload.delete({ collection: 'categories', id })).rejects.toMatchObject({
        status: 409,
      })
    } finally {
      await payload.delete({ collection: 'pages', id: page.id })
      await payload.delete({ collection: 'categories', id })
    }
  })

  it('checks references created earlier in the same transaction', async () => {
    const req = await createLocalReq({}, payload)
    await initTransaction(req)
    try {
      const { id } = await payload.create({
        collection: 'categories',
        data: { title: 'Category', slug: randomUUID(), sortOrder: 0 },
        req,
      })
      await payload.create({
        collection: 'posts',
        data: {
          title: 'Test',
          slug: randomUUID(),
          category: id,
          sortOrder: 0,
          body: {
            root: {
              type: 'root',
              version: 1,
              direction: 'ltr',
              indent: 0,
              format: '',
              children: [
                {
                  type: 'paragraph',
                  version: 1,
                  children: [{ type: 'text', version: 1, text: 'Test', format: 0 }],
                },
              ],
            },
          },
          _status: 'published',
        },
        req,
      })
      await expect(payload.delete({ collection: 'categories', id, req })).rejects.toMatchObject({
        status: 409,
      })
    } finally {
      await killTransaction(req)
    }
  })
})
