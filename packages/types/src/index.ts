import type { Language } from './page'

/**
 * Public content contract shared by apps/cms and apps/web.
 *
 * These types describe the JSON returned by the CMS DTO endpoints:
 * - GET /api/pages/slug/:slug, /api/posts/* and /api/categories/counts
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

export type LinkDTO = { label: string; href: string }
export type MenuItemDTO = LinkDTO & { children: LinkDTO[] }

export type SEODTO = {
  title: string | null
  description: string | null
  image: MediaDTO | null
  noIndex: boolean
}

export type CategoryDTO = { id: number; title: string; slug: string }
export type CategoryCountDTO = CategoryDTO & { count: number }

export type PostCardDTO = {
  id: number
  title: string
  slug: string
  category: CategoryDTO
  excerpt: string | null
  cover: MediaDTO | null
  publishedAt: string | null
}

export type LocalizedContent = {
  contentLanguage: Language
  indexableLanguages: Language[]
}

export type PostDTO = LocalizedContent &
  Omit<PostCardDTO, 'category'> & {
    category: CategoryDTO | null
    _status: PageStatus
    html: string
    seo: SEODTO
  }

export type PostListDTO = {
  docs: PostCardDTO[]
  page: number
  totalPages: number
  totalDocs: number
}

export type BlockDTO =
  | HeroBlockDTO
  | MediaBlockDTO
  | RichTextSectionBlockDTO
  | { blockType: 'video'; heading: string; src: string; poster: MediaDTO | null }
  | {
      blockType: 'cardGrid'
      heading: string
      cards: {
        title: string
        description: string
        image: MediaDTO | null
        href: string | null
      }[]
    }
  | { blockType: 'stats'; heading: string; items: { label: string; value: string }[] }
  | { blockType: 'callToAction'; heading: string; description: string; link: LinkDTO }
  | { blockType: 'postList'; heading: string; category: CategoryDTO | null; limit: number }
  | { blockType: 'contactForm'; heading: string; recipient: string }
  | { blockType: 'faq'; heading: string; items: { question: string; answer: string }[] }

export type BlockType = BlockDTO['blockType']

export type PageDTO = LocalizedContent & {
  id: number
  /** Empty for an unfinished draft title. */
  title: string
  slug: string
  _status: PageStatus
  content: BlockDTO[]
  seo: SEODTO
}

export type SiteSettingsDTO = {
  siteName: string | null
  description?: string | null
  logo?: MediaDTO | null
  shareImage?: MediaDTO | null
  navigation?: MenuItemDTO[]
  footerLinks?: LinkDTO[]
  copyright?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  socialLinks?: LinkDTO[]
}

export type DiscoveryEntry = {
  path: string
  updatedAt: string
  titles: Partial<Record<Language, string>>
}

export type DiscoveryBatch = {
  entries: DiscoveryEntry[]
  next: number | null
}
