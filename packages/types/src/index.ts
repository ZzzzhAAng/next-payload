/**
 * Public content contract shared by apps/cms and apps/web.
 *
 * These types describe the JSON returned by the CMS DTO endpoints:
 * - GET /api/pages/slug/:slug
 * - GET /api/posts/slug/:slug
 * - GET /api/posts/list
 * - GET /api/categories/dto
 * - GET /api/globals/site-settings/dto
 * - GET /api/globals/navigation/dto
 *
 * Content is bilingual. Localized values are keyed by `Locale`; blocks are
 * stored per language, so text inside a block is a plain string.
 *
 * This file must stay free of Payload imports: it is the public boundary
 * between the CMS and the web app.
 */

/** Supported content languages. `zh` is the default language. */
export type Locale = 'zh' | 'en'

/** A text value available in both site languages. */
export type LocalizedText = { zh: string; en: string }

/** A text value that may be missing in either language. */
export type LocalizedNullableText = { zh: string | null; en: string | null }

export type MediaDTO = {
  /** Absolute URL of the uploaded file. */
  url: string
  alt: string
  width: number | null
  height: number | null
}

export type PageStatus = 'draft' | 'published'

export type SeoDTO = {
  title: string | null
  description: string | null
  ogImage: MediaDTO | null
  canonical: string | null
  noindex: boolean
}

export type LocalizedSeo = Record<Locale, SeoDTO>

export type CtaLinkDTO = {
  label: string
  href: string
}

export type HeroBlockDTO = {
  blockType: 'hero'
  heading: string
  subheading: string | null
  image: MediaDTO | null
  /** Small eyebrow label above the heading, e.g. "空间智能引擎". */
  label: string | null
  /** Longer paragraph shown with the hero. */
  description: string | null
  primaryCta: CtaLinkDTO | null
  secondaryCta: CtaLinkDTO | null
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

export type VideoBlockDTO = {
  blockType: 'video'
  /** `upload` videos live in the CMS media library, `embed` ones use an external URL. */
  mode: 'upload' | 'embed'
  src: string | null
  poster: MediaDTO | null
  caption: string | null
}

export type CardGridCardDTO = {
  icon: MediaDTO | null
  title: string
  description: string | null
  href: string | null
}

export type CardGridBlockDTO = {
  blockType: 'cardGrid'
  label: string | null
  heading: string | null
  description: string | null
  linkLabel: string | null
  linkHref: string | null
  /** `grid` = plain card grid; `orbit` = the rotating ring used on the home page. */
  layout: 'grid' | 'orbit'
  cards: CardGridCardDTO[]
}

export type ResearchItemDTO = {
  venue: string | null
  year: string
  title: string
  image: MediaDTO | null
  href: string | null
}

export type ResearchListBlockDTO = {
  blockType: 'researchList'
  label: string | null
  heading: string
  description: string | null
  linkLabel: string | null
  linkHref: string | null
  items: ResearchItemDTO[]
}

export type StatsItemDTO = {
  /** Pre-formatted value, e.g. "8M +". */
  value: string
  label: string
}

export type StatsBlockDTO = {
  blockType: 'stats'
  items: StatsItemDTO[]
}

export type TestimonialBlockDTO = {
  blockType: 'testimonial'
  quote: string
  author: string
  affiliation: string | null
  avatar: MediaDTO | null
}

export type CtaBannerBlockDTO = {
  blockType: 'ctaBanner'
  heading: string
  subheading: string | null
  buttonLabel: string
  buttonHref: string
  backgroundImage: MediaDTO | null
}

export type ContactFormBlockDTO = {
  blockType: 'contactForm'
  heading: string
  description: string | null
  buttonLabel: string
}

export type PostListBlockDTO = {
  blockType: 'postList'
  /** Slug of the category to list, or null when no category is selected. */
  category: string | null
  limit: number
  heading: string | null
}

export type BlockDTO =
  | HeroBlockDTO
  | RichTextSectionBlockDTO
  | MediaBlockDTO
  | VideoBlockDTO
  | CardGridBlockDTO
  | ResearchListBlockDTO
  | StatsBlockDTO
  | TestimonialBlockDTO
  | CtaBannerBlockDTO
  | ContactFormBlockDTO
  | PostListBlockDTO

export type BlockType = BlockDTO['blockType']

export type LocalizedBlocks = Record<Locale, BlockDTO[]>

export type CategoryDTO = {
  id: number
  slug: string
  name: LocalizedText
  description: LocalizedNullableText
  /** Number of published posts in this category (only set by the categories endpoint). */
  count?: number
}

export type PageDTO = {
  id: number
  title: LocalizedText
  slug: string
  _status: PageStatus
  content: LocalizedBlocks
  seo: LocalizedSeo
}

export type PostDTO = {
  id: number
  slug: string
  category: CategoryDTO | null
  title: LocalizedText
  excerpt: LocalizedNullableText
  coverImage: MediaDTO | null
  content: LocalizedBlocks
  seo: LocalizedSeo
  _status: PageStatus
  publishedAt: string | null
  updatedAt: string
}

export type PostSummaryDTO = {
  id: number
  slug: string
  category: CategoryDTO | null
  title: LocalizedText
  excerpt: LocalizedNullableText
  coverImage: MediaDTO | null
  publishedAt: string | null
}

export type PostListDTO = {
  docs: PostSummaryDTO[]
  page: number
  totalPages: number
  totalDocs: number
}

export type MenuItemDTO = {
  id: string | null
  label: LocalizedText
  href: string
  external: boolean
  children: MenuItemDTO[]
}

export type NavigationDTO = {
  items: MenuItemDTO[]
}

export type SocialLinksDTO = {
  twitter: string | null
  linkedin: string | null
  github: string | null
  huggingface: string | null
}

export type SiteSettingsDTO = {
  siteName: LocalizedText
  siteDescription: LocalizedNullableText
  logoUrl: string | null
  email: string | null
  phone: string | null
  socialLinks: SocialLinksDTO
  footerCopyright: LocalizedNullableText
}

export type LocalizedBoolean = { zh: boolean; en: boolean }

/**
 * Lightweight entries used by /sitemap.xml. `noindex` mirrors the per-locale
 * SEO flag so noindex URLs can be left out of the sitemap.
 */
export type SitemapPageEntryDTO = {
  slug: string
  updatedAt: string
  noindex: LocalizedBoolean
}

export type SitemapPostEntryDTO = SitemapPageEntryDTO & {
  /** Category slug, e.g. `news`. */
  category: string | null
}

export type SitemapDataDTO = {
  pages: SitemapPageEntryDTO[]
  posts: SitemapPostEntryDTO[]
}
