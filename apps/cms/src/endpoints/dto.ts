import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type {
  BlockDTO,
  CategoryDTO,
  CtaLinkDTO,
  MediaDTO,
  MenuItemDTO,
  NavigationDTO,
  PageDTO,
  PostDTO,
  PostSummaryDTO,
  SeoDTO,
  SiteSettingsDTO,
} from '@repo/types'

import type {
  CardGridBlock,
  Category,
  ContactFormBlock,
  CtaBannerBlock,
  HeroBlock,
  Media,
  MediaBlock,
  Navigation,
  Page,
  Post,
  PostListBlock,
  ResearchListBlock,
  RichTextSectionBlock,
  SiteSetting,
  StatsBlock,
  TestimonialBlock,
  VideoBlock,
} from '../payload-types'

type Upload = null | number | Media | undefined

/**
 * Convert a Payload upload relationship into the public DTO. Media URLs are
 * stored relative to the CMS, so resolve them against the public media origin.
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
 * Rewrite those attributes against the public media origin, leaving regular links
 * (which point at front-end routes) untouched.
 */
const resolveMediaURLsInHTML = (html: string, baseURL: string): string =>
  html.replace(/((?:src|href)=")(\/api\/media\/[^"]*)(")/g, (_match, prefix, url, quote) => {
    return `${prefix}${new URL(url, baseURL).toString()}${quote}`
  })

type SeoGroup = {
  title?: null | string
  description?: null | string
  ogImage?: Media | null | number
  canonical?: null | string
  noindex?: boolean | null
}

export const toSeoDTO = (seo: SeoGroup | null | undefined, baseURL?: string): SeoDTO => ({
  title: seo?.title ?? null,
  description: seo?.description ?? null,
  ogImage: toMediaDTO(seo?.ogImage ?? null, baseURL),
  canonical: seo?.canonical ?? null,
  noindex: Boolean(seo?.noindex),
})

type AnyBlock =
  | HeroBlock
  | RichTextSectionBlock
  | MediaBlock
  | VideoBlock
  | CardGridBlock
  | ResearchListBlock
  | StatsBlock
  | TestimonialBlock
  | CtaBannerBlock
  | ContactFormBlock
  | PostListBlock

const toCtaLinkDTO = (cta: unknown): CtaLinkDTO | null => {
  const { label, href } = (cta ?? {}) as { label?: string | null; href?: string | null }

  if (!label || !href) {
    return null
  }

  return { label, href }
}

const toBlockDTO = (block: AnyBlock, baseURL?: string): BlockDTO | null => {
  switch (block.blockType) {
    case 'hero':
      return {
        blockType: 'hero',
        heading: block.heading,
        subheading: block.subheading ?? null,
        image: toMediaDTO(block.image, baseURL),
        label: block.label ?? null,
        description: block.description ?? null,
        primaryCta: toCtaLinkDTO(block.primaryCta),
        secondaryCta: toCtaLinkDTO(block.secondaryCta),
      }

    case 'richTextSection': {
      const html = convertLexicalToHTML({
        data: block.richText as unknown as SerializedEditorState,
        disableContainer: true,
      })

      return {
        blockType: 'richTextSection',
        html: baseURL ? resolveMediaURLsInHTML(html, baseURL) : html,
      }
    }

    case 'mediaBlock':
      return {
        blockType: 'mediaBlock',
        media: toMediaDTO(block.media, baseURL),
        caption: block.caption ?? null,
      }

    case 'video': {
      const uploaded =
        block.video && typeof block.video === 'object' ? toMediaDTO(block.video, baseURL) : null

      return {
        blockType: 'video',
        mode: block.mode,
        src: block.mode === 'upload' ? (uploaded?.url ?? null) : (block.embedUrl ?? null),
        poster: toMediaDTO(block.poster, baseURL),
        caption: block.caption ?? null,
      }
    }

    case 'cardGrid':
      return {
        blockType: 'cardGrid',
        label: block.label ?? null,
        heading: block.heading ?? null,
        description: block.description ?? null,
        linkLabel: block.link?.label ?? null,
        linkHref: block.link?.href ?? null,
        layout: block.layout === 'orbit' ? 'orbit' : 'grid',
        cards: (block.cards ?? []).map((card) => ({
          icon: toMediaDTO(card.icon, baseURL),
          title: card.title,
          description: card.description ?? null,
          href: card.href ?? null,
        })),
      }

    case 'researchList':
      return {
        blockType: 'researchList',
        label: block.label ?? null,
        heading: block.heading,
        description: block.description ?? null,
        linkLabel: block.link?.label ?? null,
        linkHref: block.link?.href ?? null,
        items: (block.items ?? []).map((item) => ({
          venue: item.venue || null,
          year: item.year,
          title: item.title,
          image: toMediaDTO(item.image, baseURL),
          href: item.href ?? null,
        })),
      }

    case 'stats':
      return {
        blockType: 'stats',
        items: (block.items ?? []).map((item) => ({
          value: item.value,
          label: item.label,
        })),
      }

    case 'testimonial':
      return {
        blockType: 'testimonial',
        quote: block.quote,
        author: block.author,
        affiliation: block.affiliation ?? null,
        avatar: toMediaDTO(block.avatar, baseURL),
      }

    case 'ctaBanner':
      return {
        blockType: 'ctaBanner',
        heading: block.heading,
        subheading: block.subheading ?? null,
        buttonLabel: block.buttonLabel,
        buttonHref: block.buttonHref,
        backgroundImage: toMediaDTO(block.backgroundImage, baseURL),
      }

    case 'contactForm':
      return {
        blockType: 'contactForm',
        heading: block.heading,
        description: block.description ?? null,
        buttonLabel: block.buttonLabel,
      }

    case 'postList': {
      const category =
        block.category && typeof block.category === 'object' ? block.category.slug : null

      return {
        blockType: 'postList',
        category,
        limit: block.limit ?? 3,
        heading: block.heading ?? null,
      }
    }
  }
}

const toBlocksDTO = (blocks: AnyBlock[] | null | undefined, baseURL?: string): BlockDTO[] =>
  (blocks ?? []).flatMap((block) => {
    const dto = toBlockDTO(block, baseURL)
    return dto ? [dto] : []
  })

export const toPageDTO = (page: Page, baseURL?: string): PageDTO => ({
  id: page.id,
  title: { zh: page.title_zh ?? '', en: page.title_en ?? '' },
  slug: page.slug,
  _status: page._status === 'published' ? 'published' : 'draft',
  content: {
    zh: toBlocksDTO(page.content_zh, baseURL),
    en: toBlocksDTO(page.content_en, baseURL),
  },
  seo: {
    zh: toSeoDTO(page.seo_zh, baseURL),
    en: toSeoDTO(page.seo_en, baseURL),
  },
})

export const toCategoryDTO = (category: Category): CategoryDTO => ({
  id: category.id,
  slug: category.slug,
  name: { zh: category.name_zh ?? '', en: category.name_en ?? '' },
  description: {
    zh: category.description_zh ?? null,
    en: category.description_en ?? null,
  },
})

const toPostCategory = (category: Post['category']): CategoryDTO | null =>
  category && typeof category === 'object' ? toCategoryDTO(category) : null

export const toPostSummaryDTO = (post: Post, baseURL?: string): PostSummaryDTO => ({
  id: post.id,
  slug: post.slug,
  category: toPostCategory(post.category),
  title: { zh: post.title_zh ?? '', en: post.title_en ?? '' },
  excerpt: { zh: post.excerpt_zh ?? null, en: post.excerpt_en ?? null },
  coverImage: toMediaDTO(post.coverImage, baseURL),
  publishedAt: post.publishedAt ?? null,
})

export const toPostDTO = (post: Post, baseURL?: string): PostDTO => ({
  ...toPostSummaryDTO(post, baseURL),
  content: {
    zh: toBlocksDTO(post.content_zh, baseURL),
    en: toBlocksDTO(post.content_en, baseURL),
  },
  seo: {
    zh: toSeoDTO(post.seo_zh, baseURL),
    en: toSeoDTO(post.seo_en, baseURL),
  },
  _status: post._status === 'published' ? 'published' : 'draft',
  updatedAt: post.updatedAt,
})

type MenuItem = NonNullable<Navigation['items']>[number]
type MenuChild = NonNullable<MenuItem['children']>[number]

const toMenuChildDTO = (child: MenuChild): MenuItemDTO => ({
  id: child.id ?? null,
  label: { zh: child.label_zh ?? '', en: child.label_en ?? '' },
  href: child.href,
  external: Boolean(child.external),
  children: [],
})

const toMenuItemDTO = (item: MenuItem): MenuItemDTO => ({
  id: item.id ?? null,
  label: { zh: item.label_zh ?? '', en: item.label_en ?? '' },
  href: item.href,
  external: Boolean(item.external),
  children: (item.children ?? []).map(toMenuChildDTO),
})

export const toNavigationDTO = (navigation: Navigation): NavigationDTO => ({
  items: (navigation.items ?? []).map(toMenuItemDTO),
})

export const toSiteSettingsDTO = (settings: SiteSetting): SiteSettingsDTO => ({
  siteName: { zh: settings.siteName_zh ?? '', en: settings.siteName_en ?? '' },
  siteDescription: {
    zh: settings.siteDescription_zh ?? null,
    en: settings.siteDescription_en ?? null,
  },
  logoUrl: settings.logoUrl ?? null,
  email: settings.email ?? null,
  phone: settings.phone ?? null,
  socialLinks: {
    twitter: settings.socialLinks?.twitter ?? null,
    linkedin: settings.socialLinks?.linkedin ?? null,
    github: settings.socialLinks?.github ?? null,
    huggingface: settings.socialLinks?.huggingface ?? null,
  },
  footerCopyright: {
    zh: settings.footerCopyright_zh ?? null,
    en: settings.footerCopyright_en ?? null,
  },
})
