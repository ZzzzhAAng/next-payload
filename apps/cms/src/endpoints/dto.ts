import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { BlockDTO, MediaDTO, PageDTO, SiteSettingsDTO } from '@repo/types'

import type {
  HeroBlock,
  Media,
  MediaBlock,
  Page,
  RichTextSectionBlock,
  SiteSetting,
} from '../payload-types'

type Upload = null | number | Media | undefined

/**
 * Convert a Payload upload relationship into the public DTO. Media URLs are
 * stored relative to the CMS, so resolve them against the request origin.
 */
export const toMediaDTO = (media: Upload, baseURL?: string): MediaDTO | null => {
  if (!media || typeof media !== 'object' || !media.url) {
    return null
  }

  let url = media.url

  if (baseURL && !/^https?:\/\//i.test(url)) {
    try {
      url = new URL(url, baseURL).toString()
    } catch {
      // Keep the original URL if it cannot be resolved.
    }
  }

  return {
    url,
    alt: media.alt,
    width: media.width ?? null,
    height: media.height ?? null,
  }
}

/**
 * The Lexical HTML converter emits Payload media URLs as root-relative paths.
 * Rewrite those attributes against the request origin, leaving regular links
 * (which point at front-end routes) untouched.
 */
const resolveMediaURLsInHTML = (html: string, baseURL: string): string =>
  html.replace(/((?:src|href)=")(\/api\/media\/[^"]*)(")/g, (_match, prefix, url, quote) => {
    return `${prefix}${new URL(url, baseURL).toString()}${quote}`
  })

const toBlockDTO = (
  block: HeroBlock | MediaBlock | RichTextSectionBlock,
  baseURL?: string,
): BlockDTO | null => {
  if (block.blockType === 'hero') {
    return {
      blockType: 'hero',
      heading: block.heading,
      subheading: block.subheading ?? null,
      image: toMediaDTO(block.image, baseURL),
    }
  }

  if (block.blockType === 'richTextSection') {
    const html = convertLexicalToHTML({
      data: block.richText as unknown as SerializedEditorState,
      disableContainer: true,
    })

    return {
      blockType: 'richTextSection',
      html: baseURL ? resolveMediaURLsInHTML(html, baseURL) : html,
    }
  }

  if (block.blockType === 'mediaBlock') {
    return {
      blockType: 'mediaBlock',
      media: toMediaDTO(block.media, baseURL),
      caption: block.caption ?? null,
    }
  }

  return null
}

export const toPageDTO = (page: Page, baseURL?: string): PageDTO => ({
  id: page.id,
  title: page.title,
  slug: page.slug,
  _status: page._status === 'published' ? 'published' : 'draft',
  content: (page.content ?? []).flatMap((block) => {
    const dto = toBlockDTO(block, baseURL)
    return dto ? [dto] : []
  }),
})

export const toSiteSettingsDTO = (settings: SiteSetting): SiteSettingsDTO => ({
  siteName: settings.siteName ?? null,
})
