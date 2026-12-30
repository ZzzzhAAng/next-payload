import config from '@/payload.config'
import { indexableLanguages } from '@/endpoints/language'
import { localizedPath, pagePath } from '@repo/types/page'
import { toMediaDTO, toPageDTO, toSiteSettingsDTO } from '@/endpoints/dto'
import { pagesBySlugEndpoint } from '@/endpoints/pages'
import type { Media, Page, RichTextSectionBlock, SiteSetting } from '@/payload-types'
import type { PageDTO } from '@repo/types'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unlink } from 'node:fs/promises'
import type { Payload, PayloadRequest } from 'payload'
import { getPayload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { linkText } from '../helpers/linkText'

let payload: Payload
let page: Page

const slug = `dto-test-${Date.now()}`

async function readPage(slug: string): Promise<PageDTO> {
  const response = await pagesBySlugEndpoint.handler({
    payload,
    user: null,
    origin: 'http://localhost:3000',
    routeParams: { slug },
    searchParams: new URLSearchParams(),
  } as unknown as PayloadRequest)
  expect(response.status).toBe(200)
  return response.json()
}

const richText: RichTextSectionBlock['richText'] = {
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: [
      {
        type: 'heading',
        tag: 'h2',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        children: [
          {
            type: 'text',
            text: 'Hello DTO',
            detail: 0,
            format: 0,
            mode: 'normal',
            style: '',
            version: 1,
          },
        ],
      },
      {
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        textFormat: 0,
        textStyle: '',
        children: [
          {
            type: 'text',
            text: 'Body text',
            detail: 0,
            format: 0,
            mode: 'normal',
            style: '',
            version: 1,
          },
        ],
      },
    ],
  },
}

describe('translation rules', () => {
  it('does not advertise an incomplete page or an empty Lexical paragraph', () => {
    const doc = { title: '标题', body: richText, titleEn: 'Title', _status: 'published' as const }
    const empty = {
      root: { ...richText.root, children: [{ type: 'paragraph', version: 1, children: [] }] },
    }
    expect(indexableLanguages({ ...doc, body: empty })).toEqual([])
    expect(
      indexableLanguages({ ...doc, contentEn: [{ blockType: 'mediaBlock', media: 123 }] }),
    ).toEqual(['zh'])
    const nodes = (value: unknown) => ({
      root: {
        ...richText.root,
        children: [{ type: 'upload', relationTo: 'media', value, version: 1 }],
      },
    })
    expect(indexableLanguages({ ...doc, bodyEn: nodes(123) })).toEqual(['zh'])
    expect(
      indexableLanguages({
        ...doc,
        bodyEn: nodes({ url: '/api/media/file/note.pdf', mimeType: 'application/pdf' }),
      }),
    ).toEqual(['zh', 'en'])
    expect(indexableLanguages({ ...doc, bodyEn: empty })).toEqual(['zh'])
    expect(
      indexableLanguages({
        ...doc,
        contentEn: [{ blockType: 'richTextSection', richText: empty }],
      }),
    ).toEqual(['zh'])
    expect(indexableLanguages({ ...doc, bodyEn: richText, titleEn: '  ' })).toEqual(['zh'])
    expect(indexableLanguages({ ...doc, bodyEn: richText, seo: { noIndex: true } })).toEqual(['en'])
    expect(indexableLanguages({ ...doc, bodyEn: richText, _status: 'draft' })).toEqual([])
  })
  it('prefixes relative page links exactly once and preserves explicit languages and media', () => {
    expect(pagePath('docs/our team', 'en')).toBe('/en/docs/our%20team')
    expect(localizedPath('/home?x=1#intro', 'en')).toBe('/en?x=1#intro')
    for (const href of [
      '/zh/about',
      '/en/posts',
      '/api/media/file/a.pdf',
      'https://example.org/page',
    ]) {
      expect(localizedPath(href, 'en')).toBe(href)
    }
  })
})

describe('DTO mapping', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    page = await payload.create({
      collection: 'pages',
      data: {
        title: 'DTO page',
        slug,
        _status: 'published',
        content: [
          { blockType: 'hero', heading: 'Hello DTO', subheading: 'Subtitle' },
          { blockType: 'richTextSection', richText },
        ],
      },
    })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'pages', where: { slug: { in: [slug, `${slug}-media`] } } })
  })

  it('maps a Page document to PageDTO', () => {
    const dto = toPageDTO(page, 'http://localhost:3000')

    expect(dto.id).toBe(page.id)
    expect(dto.slug).toBe(slug)
    expect(dto._status).toBe('published')
    expect(dto.content[0]).toEqual({
      blockType: 'hero',
      heading: 'Hello DTO',
      subheading: 'Subtitle',
      image: null,
    })

    const richTextBlock = dto.content[1]
    expect(richTextBlock.blockType).toBe('richTextSection')
    if (richTextBlock.blockType === 'richTextSection') {
      expect(richTextBlock.html).toContain('<h2>Hello DTO</h2>')
      expect(richTextBlock.html).toContain('<p>Body text</p>')
      expect(richTextBlock).not.toHaveProperty('richText')
    }
  })

  it('versions image URLs on the public media origin and skips non-images', () => {
    const media = {
      id: 1,
      alt: 'Alt text',
      url: 'http://cms-internal:3000/api/media/file/image.jpg',
      updatedAt: '2026-01-01T12:00:00Z',
      mimeType: 'image/jpeg',
      width: 1200,
      height: 630,
    } as Media

    const origin = 'https://media.example.com'
    expect(toMediaDTO(media, origin)).toEqual({
      url: 'https://media.example.com/api/media/file/image.jpg?v=2026-01-01T12%3A00%3A00Z',
      alt: 'Alt text',
      width: 1200,
      height: 630,
    })
    expect(toMediaDTO({ ...media, mimeType: 'text/plain' }, origin)).toBeNull()
    expect(toMediaDTO(null, origin)).toBeNull()
  })

  it('links home to the root and retains regular external links and their escaping', () => {
    const content = [linkText({ id: 1, slug: 'home', _status: 'published' })]
    const [block] = toPageDTO({ ...page, content }, 'https://cms.example.com').content
    expect(block).toMatchObject({ html: expect.stringContaining('href="/"') })
    expect(block).toMatchObject({
      html: expect.stringContaining('href="https://example.com/a?x=1&amp;y=2"'),
    })
  })

  it('keeps manual file links on the media host without exposing a draft slug', () => {
    const content = [
      linkText({ id: 1, slug: 'private-draft', _status: 'draft' }, '/api/media/file/note.pdf'),
    ]
    const [block] = toPageDTO({ ...page, content }, 'https://assets.example.com').content
    expect(block).toMatchObject({
      html: expect.stringContaining('href="https://assets.example.com/api/media/file/note.pdf"'),
    })
    expect(block).toMatchObject({ html: expect.not.stringContaining('private-draft') })
  })

  it('rejects attachments in image fields but retains them as links in rich text', async () => {
    const data = Buffer.from('Download')
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Attachment' },
      file: { data, name: `${slug}.txt`, mimetype: 'text/plain', size: data.length },
    })
    try {
      for (const block of [
        { blockType: 'hero', heading: 'Invalid image', image: media.id },
        { blockType: 'mediaBlock', media: media.id },
      ] as const) {
        await expect(
          payload.create({
            collection: 'pages',
            data: {
              title: 'Invalid',
              slug: `${slug}-invalid`,
              _status: 'published',
              content: [block],
            },
          }),
        ).rejects.toMatchObject({ name: 'ValidationError' })
      }
      const upload = { type: 'upload', relationTo: 'media', value: media, fields: {}, version: 1 }
      const content: RichTextSectionBlock[] = [
        {
          blockType: 'richTextSection',
          richText: { root: { ...richText.root, children: [upload] } },
        },
      ]
      const [block] = toPageDTO({ ...page, content }, 'https://assets.example.com').content
      expect(block).toMatchObject({
        html: expect.stringContaining('<a href="https://assets.example.com/api/media/file/'),
      })
    } finally {
      await payload.delete({ collection: 'media', id: media.id })
    }
  })

  it('updates links on rename and preserves only the label for unavailable targets', async () => {
    const target = await payload.create({
      collection: 'pages',
      data: { title: 'Target', slug: `${slug}-target`, _status: 'published' },
    })
    const source = await payload.create({
      collection: 'pages',
      data: {
        title: 'Source',
        slug: `${slug}-source`,
        _status: 'published',
        content: [linkText(target.id)],
      },
    })
    const html = async () => {
      const [block] = (await readPage(source.slug)).content
      if (block.blockType !== 'richTextSection') throw new Error('Missing rich-text block')
      return block.html
    }
    try {
      expect(await html()).toContain(
        `href="/${target.slug}" rel="noopener noreferrer" target="_blank"`,
      )
      const renamed = `目标 ${slug}`
      await payload.update({
        collection: 'pages',
        id: target.id,
        data: { slug: renamed, _status: 'published' },
      })
      expect(await html()).toContain(`href="/${encodeURIComponent(renamed)}"`)
      await payload.update({ collection: 'pages', id: target.id, data: { _status: 'draft' } })
      const unavailable = await html()
      expect(unavailable).toContain('<p><strong>Target</strong>')
      expect(unavailable).not.toContain('href="#"')
      await payload.delete({ collection: 'pages', id: target.id })
      expect(await html()).toBe(unavailable)
    } finally {
      await payload.delete({ collection: 'pages', where: { id: { in: [source.id, target.id] } } })
    }
  })

  it('maps media blocks and populates upload nodes in rich text', async () => {
    const filePath = join(tmpdir(), `dto-test-${Date.now()}.png`)
    await sharp({
      create: { width: 4, height: 3, channels: 3, background: { r: 255, g: 0, b: 0 } },
    })
      .png()
      .toFile(filePath)

    const media = await payload.create({
      collection: 'media',
      data: { alt: 'DTO image' },
      filePath,
    })

    const mediaPage = await payload.create({
      collection: 'pages',
      data: {
        title: 'DTO media page',
        slug: `${slug}-media`,
        _status: 'published',
        content: [
          { blockType: 'mediaBlock', media: media.id, caption: 'Media caption' },
          { blockType: 'hero', heading: 'Image', image: media.id },
          {
            blockType: 'richTextSection',
            richText: {
              root: {
                type: 'root',
                format: '',
                indent: 0,
                version: 1,
                direction: 'ltr',
                children: [
                  {
                    type: 'upload',
                    version: 1,
                    fields: {},
                    relationTo: 'media',
                    id: 'dto-test-upload',
                    value: media.id,
                  },
                ],
              },
            },
          },
        ],
      },
    })

    vi.stubEnv('MEDIA_ORIGIN', 'https://assets.example.com')
    const checkImage = async (alt: string) => {
      const [picture, hero, text] = (await readPage(mediaPage.slug)).content
      if (picture.blockType !== 'mediaBlock' || !picture.media) throw new Error('Image missing')
      const { url } = picture.media
      expect(url).toMatch(/^https:\/\/assets\.example\.com\/api\/media\/file\/.+\?v=.+/)
      expect(picture.media).toMatchObject({ alt, width: 4, height: 3 })
      expect(hero).toMatchObject({ image: picture.media })
      expect(text).toMatchObject({ html: expect.stringContaining(`src="${url}"`) })
      expect(text).toMatchObject({ html: expect.stringContaining(`alt="${alt}"`) })
      return url
    }
    try {
      const initial = await checkImage('DTO image')
      await payload.update({ collection: 'media', id: media.id, data: { alt: 'Updated' } })
      const updated = await checkImage('Updated')
      expect(new URL(updated).pathname).toBe(new URL(initial).pathname)
      expect(updated).not.toBe(initial)
      await sharp({
        create: { width: 4, height: 3, channels: 3, background: { r: 0, g: 0, b: 255 } },
      })
        .png()
        .toFile(filePath)
      await payload.update({
        collection: 'media',
        id: media.id,
        data: { alt: 'Replaced' },
        filePath,
        overwriteExistingFiles: true,
      })
      const replacement = await checkImage('Replaced')
      expect(new URL(replacement).pathname).toBe(new URL(updated).pathname)
      expect(replacement).not.toBe(updated)
      await expect(payload.delete({ collection: 'media', id: media.id })).rejects.toMatchObject({
        status: 409,
      })
      expect(await checkImage('Replaced')).toBe(replacement)
    } finally {
      vi.unstubAllEnvs()
      await payload.delete({ collection: 'pages', id: mediaPage.id })
      await payload.delete({ collection: 'media', where: { id: { equals: media.id } } })
      await unlink(filePath).catch(() => {})
    }
  })

  it('maps site settings to SiteSettingsDTO', () => {
    const settings = {
      id: 1,
      siteName: 'Demo site',
    } as unknown as SiteSetting

    expect(toSiteSettingsDTO(settings, 'http://localhost:3000')).toEqual({
      description: null,
      logo: null,
      shareImage: null,
      navigation: [],
      footerLinks: [],
      socialLinks: [],
      copyright: null,
      email: null,
      phone: null,
      address: null,
      siteName: 'Demo site',
    })
  })

  it('serves PageDTO from the custom endpoint', async () => {
    expect(await readPage(slug)).toEqual(toPageDTO(page, 'http://localhost:3000'))
  })

  it('returns 404 for an unknown slug', async () => {
    const request = {
      payload,
      user: null,
      routeParams: { slug: `missing-${slug}` },
      searchParams: new URLSearchParams(),
      origin: 'http://localhost:3000',
    } as unknown as PayloadRequest

    const response = await pagesBySlugEndpoint.handler(request)

    expect(response.status).toBe(404)
  })
})
