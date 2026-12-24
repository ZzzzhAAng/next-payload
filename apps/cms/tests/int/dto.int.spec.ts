import config from '@/payload.config'
import { toMediaDTO, toPageDTO, toSiteSettingsDTO } from '@/endpoints/dto'
import { pagesBySlugEndpoint } from '@/endpoints/pages'
import type { Media, Page, RichTextSectionBlock, SiteSetting } from '@/payload-types'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unlink } from 'node:fs/promises'
import type { Payload, PayloadRequest } from 'payload'
import { getPayload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
let page: Page

const slug = `dto-test-${Date.now()}`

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

describe('DTO mapping', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    page = await payload.create({
      collection: 'pages',
      data: {
        title_zh: 'DTO page',
        title_en: 'DTO page (EN)',
        slug,
        _status: 'published',
        content_zh: [
          { blockType: 'hero', heading: 'Hello DTO', subheading: 'Subtitle' },
          { blockType: 'richTextSection', richText },
        ],
        content_en: [{ blockType: 'hero', heading: 'Hello DTO (EN)' }],
      },
    })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'pages', where: { slug: { in: [slug, `${slug}-media`] } } })
  })

  it('maps a Page document to PageDTO', () => {
    const dto = toPageDTO(page)

    expect(dto.id).toBe(page.id)
    expect(dto.slug).toBe(slug)
    expect(dto._status).toBe('published')
    expect(dto.title).toEqual({ zh: 'DTO page', en: 'DTO page (EN)' })
    expect(dto.content.zh[0]).toEqual({
      blockType: 'hero',
      heading: 'Hello DTO',
      subheading: 'Subtitle',
      image: null,
      label: null,
      description: null,
      primaryCta: null,
      secondaryCta: null,
    })
    expect(dto.content.en[0]).toEqual({
      blockType: 'hero',
      heading: 'Hello DTO (EN)',
      subheading: null,
      image: null,
      label: null,
      description: null,
      primaryCta: null,
      secondaryCta: null,
    })

    const richTextBlock = dto.content.zh[1]
    expect(richTextBlock.blockType).toBe('richTextSection')
    if (richTextBlock.blockType === 'richTextSection') {
      expect(richTextBlock.html).toContain('<h2>Hello DTO</h2>')
      expect(richTextBlock.html).toContain('<p>Body text</p>')
      expect(richTextBlock).not.toHaveProperty('richText')
    }
  })

  it('resolves media URLs against the CMS origin', () => {
    const media = {
      id: 1,
      alt: 'Alt text',
      url: '/api/media/file/image.jpg',
      width: 1200,
      height: 630,
    } as Media

    expect(toMediaDTO(media, 'http://localhost:3000')).toEqual({
      url: 'http://localhost:3000/api/media/file/image.jpg',
      alt: 'Alt text',
      width: 1200,
      height: 630,
    })
    expect(toMediaDTO(media)).toEqual({
      url: '/api/media/file/image.jpg',
      alt: 'Alt text',
      width: 1200,
      height: 630,
    })
    expect(toMediaDTO(null)).toBeNull()
  })

  it('maps media blocks and populates upload nodes in rich text', async () => {
    const filePath = join(tmpdir(), `dto-test-${Date.now()}.png`)
    await sharp({ create: { width: 4, height: 3, channels: 3, background: { r: 255, g: 0, b: 0 } } })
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
        title_zh: 'DTO media page',
        title_en: 'DTO media page (EN)',
        slug: `${slug}-media`,
        _status: 'published',
        content_zh: [
          { blockType: 'mediaBlock', media: media.id, caption: 'Media caption' },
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

    const found = await payload.findByID({ collection: 'pages', id: mediaPage.id, depth: 2 })
    const dto = toPageDTO(found, 'http://localhost:3000')

    expect(dto.content.zh[0]).toMatchObject({
      blockType: 'mediaBlock',
      media: {
        url: expect.stringMatching(/^http:\/\/localhost:3000\/api\/media\/file\//),
        alt: 'DTO image',
        width: 4,
        height: 3,
      },
      caption: 'Media caption',
    })

    const richTextBlock = dto.content.zh[1]
    expect(richTextBlock.blockType).toBe('richTextSection')
    if (richTextBlock.blockType === 'richTextSection') {
      expect(richTextBlock.html).toContain('<img')
      expect(richTextBlock.html).toContain('http://localhost:3000/api/media/file/')
    }

    await payload.delete({ collection: 'pages', id: mediaPage.id })
    await payload.delete({ collection: 'media', id: media.id })
    await unlink(filePath).catch(() => {})
  })

  it('maps site settings to SiteSettingsDTO', () => {
    const settings = {
      id: 1,
      siteName_zh: '演示站点',
      siteName_en: 'Demo site',
      siteDescription_zh: '中文描述',
      siteDescription_en: 'English description',
      logoUrl: 'https://cdn.example.com/logo.svg',
      email: 'hello@example.com',
      phone: null,
      socialLinks: { twitter: 'https://twitter.com/example' },
      footerCopyright_zh: null,
      footerCopyright_en: null,
    } as unknown as SiteSetting

    expect(toSiteSettingsDTO(settings)).toEqual({
      siteName: { zh: '演示站点', en: 'Demo site' },
      siteDescription: { zh: '中文描述', en: 'English description' },
      logoUrl: 'https://cdn.example.com/logo.svg',
      email: 'hello@example.com',
      phone: null,
      socialLinks: {
        twitter: 'https://twitter.com/example',
        linkedin: null,
        github: null,
        huggingface: null,
      },
      footerCopyright: { zh: null, en: null },
    })
  })

  it('serves PageDTO from the custom endpoint', async () => {
    const request = {
      payload,
      user: null,
      routeParams: { slug },
      searchParams: new URLSearchParams(),
      origin: 'http://localhost:3000',
    } as unknown as PayloadRequest

    const response = await pagesBySlugEndpoint.handler(request)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(toPageDTO(page, 'http://localhost:3000'))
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
