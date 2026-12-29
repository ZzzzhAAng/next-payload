/**
 * Public content contract shared by apps/cms and apps/web.
 *
 * These types describe the JSON returned by the CMS DTO endpoints:
 * - GET /api/pages/slug/:slug
 * - GET /api/globals/site-settings/dto
 *
 * This file must stay free of Payload imports: it is the public boundary
 * between the CMS and the web app.
 */

export type MediaDTO = {
  /** Absolute, versioned public URL of a supported image. */
  url: string
  alt: string
  width: number | null
  height: number | null
}

export type PageStatus = 'draft' | 'published'

export type HeroBlockDTO = {
  blockType: 'hero'
  /** Empty for an unfinished draft heading. */
  heading: string
  subheading: string | null
  image: MediaDTO | null
}

export type RichTextSectionBlockDTO = {
  blockType: 'richTextSection'
  /** HTML fragment rendered by the CMS. */
  html: string
}

export type MediaBlockDTO = {
  blockType: 'mediaBlock'
  media: MediaDTO | null
  caption: string | null
}

export type BlockDTO = HeroBlockDTO | RichTextSectionBlockDTO | MediaBlockDTO
export type BlockType = BlockDTO['blockType']

export type PageDTO = {
  id: number
  /** Empty for an unfinished draft title. */
  title: string
  slug: string
  _status: PageStatus
  content: BlockDTO[]
}

export type SiteSettingsDTO = {
  siteName: string | null
}
