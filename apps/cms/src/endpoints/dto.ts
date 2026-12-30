import type { SerializedLinkNode } from '@payloadcms/richtext-lexical'
import {
  convertLexicalToHTML,
  LinkHTMLConverter,
  type HTMLConvertersFunction,
} from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type {
  BlockDTO,
  CategoryDTO,
  LinkDTO,
  MediaDTO,
  PageDTO,
  PostDTO,
  PostCardDTO,
  SEODTO,
  SiteSettingsDTO,
} from '@repo/types'
import { type Language, isPagePath, isSiteLink, localizedPath, pagePath } from '@repo/types/page'

import { usableImage, usableUpload } from '../utilities/media'
import type { Category, Media, Post, Page, SiteSetting } from '../payload-types'
import { translated, indexableLanguages } from './language'

type Upload = null | number | Media | undefined

// A replacement can keep the filename. Version the source URL as well as
// expiring the page so both browsers and the Next image cache see the new file.
function mediaURL(media: Media, origin: string) {
  if (!usableUpload(media)) return null
  const source = new URL(media.url, origin)
  const url = new URL(source.pathname + source.search, origin)
  if (media.updatedAt) url.searchParams.set('v', media.updatedAt)
  return url.toString()
}

export const toMediaDTO = (media: Upload, origin: string): MediaDTO | null => {
  if (!usableImage(media)) {
    return null
  }

  const url = mediaURL(media, origin)
  if (!url) return null
  return {
    url,
    alt: media.alt ?? '',
    width: media.width ?? null,
    height: media.height ?? null,
  }
}

function publicLink(node: SerializedLinkNode, lang?: Language) {
  const doc = node.fields.doc
  if (doc?.relationTo !== 'pages' || !doc.value || typeof doc.value !== 'object') return null
  const { slug, _status } = doc.value
  return _status === 'published' && isPagePath(slug) ? pagePath(slug, lang) : null
}

const converters =
  (origin: string, lang?: Language): HTMLConvertersFunction =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    link: (args) => {
      const { node, nodesToHTML } = args
      const internal = node.fields.linkType === 'internal'
      const href = internal ? publicLink(node, lang) : node.fields.url
      // Preserve formatting if the target is missing, unpublished or unsupported.
      if (!href) return nodesToHTML({ nodes: node.children }).join('')
      const link = internal
        ? LinkHTMLConverter({ internalDocToHref: () => href }).link
        : defaultConverters.link
      if (typeof link !== 'function') return nodesToHTML({ nodes: node.children }).join('')
      // Also preserve manually entered, root-relative file links from older content.
      if (!internal && href.startsWith('/')) {
        const url = href.startsWith('/api/media/')
          ? new URL(href, origin).toString()
          : localizedPath(href, lang)
        const fields = { ...node.fields, url }
        return link({ ...args, node: { ...node, fields } })
      }
      return link(args)
    },
    upload: (args) => {
      const { node } = args
      if (node.relationTo !== 'media' || !node.value || typeof node.value !== 'object') return ''
      const url = mediaURL(node.value, origin)
      const upload = defaultConverters.upload
      if (!url || !node.value.mimeType || typeof upload !== 'function') return ''
      // Payload handles escaping, per-node alt overrides and links for attachments.
      return upload({ ...args, node: { ...node, value: { ...node.value, url } } })
    },
  })

function html(value: unknown, origin: string, lang?: Language) {
  if (!value) return ''
  return convertLexicalToHTML({
    data: value as SerializedEditorState,
    converters: converters(origin, lang),
    disableContainer: true,
  })
}

function toSEO(seo: Page['seo'], origin: string): SEODTO {
  return {
    title: seo?.title || null,
    description: seo?.description || null,
    image: toMediaDTO(seo?.image, origin),
    noIndex: seo?.noIndex === true,
  }
}

const categoryDTO = (category?: Category | number | null, lang?: Language): CategoryDTO | null =>
  category && typeof category === 'object'
    ? {
        id: category.id,
        title: (lang === 'en' && category.titleEn?.trim()) || category.title,
        slug: category.slug,
      }
    : null

type LinkFields = { label: string; labelEn?: string | null; href: string }
function link({ label, labelEn, href }: LinkFields, lang?: Language): LinkDTO {
  return {
    label: (lang === 'en' && labelEn?.trim()) || label || '',
    href: isSiteLink(href) ? localizedPath(href, lang) : '',
  }
}

const toBlockDTO = (
  block: NonNullable<Page['content']>[number],
  origin: string,
  lang?: Language,
): BlockDTO => {
  switch (block.blockType) {
    case 'hero':
      return {
        blockType: 'hero',
        heading: block.heading ?? '',
        subheading: block.subheading ?? null,
        image: toMediaDTO(block.image, origin),
      }
    case 'richTextSection':
      return {
        blockType: 'richTextSection',
        html: html(block.richText, origin, lang),
      }
    case 'mediaBlock':
      return {
        blockType: 'mediaBlock',
        media: toMediaDTO(block.media, origin),
        caption: block.caption ?? null,
      }
    case 'video':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        src: isSiteLink(block.src) ? block.src : '',
        poster: toMediaDTO(block.poster, origin),
      }
    case 'cardGrid':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        cards: (block.cards ?? []).map((card) => ({
          title: card.title ?? '',
          description: card.description ?? '',
          href: isSiteLink(card.href) ? localizedPath(card.href, lang) : null,
          image: toMediaDTO(card.image, origin),
        })),
      }
    case 'stats':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        items: (block.items ?? []).map(({ label, value }) => ({
          label: label ?? '',
          value: value ?? '',
        })),
      }
    case 'callToAction':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        description: block.description ?? '',
        link: link(block, lang),
      }
    case 'postList':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        category: categoryDTO(block.category, lang),
        limit:
          Number.isInteger(block.limit) && block.limit > 0 && block.limit <= 12 ? block.limit : 3,
      }
    case 'contactForm':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        recipient: block.recipient ?? '',
      }
    case 'faq':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        items: (block.items ?? []).map(({ question, answer }) => ({
          question: question ?? '',
          answer: answer ?? '',
        })),
      }
    default: {
      const exhaustiveCheck: never = block
      void exhaustiveCheck
      throw new Error('Unsupported page block')
    }
  }
}

function localizedSEO(doc: Page | Post, origin: string, english: boolean, lang?: Language) {
  const seo = toSEO(english ? doc.seoEn : doc.seo, origin)
  const languages = indexableLanguages(doc)
  if (
    (lang === 'en' && !english) ||
    (doc._status === 'published' && !languages.includes(lang ?? 'zh'))
  )
    seo.noIndex = true
  return {
    contentLanguage: english ? ('en' as const) : ('zh' as const),
    indexableLanguages: languages,
    seo,
  }
}

export function toPageDTO(page: Page, origin: string, lang?: Language, preview = false): PageDTO {
  const english = lang === 'en' && (preview || translated(page))
  const content = english ? page.contentEn : page.content
  return {
    id: page.id,
    title: (english ? page.titleEn : page.title) ?? '',
    slug: page.slug ?? '',
    _status: page._status === 'published' ? 'published' : 'draft',
    ...localizedSEO(page, origin, english, lang),
    content: (content ?? []).map((block) => toBlockDTO(block, origin, lang)),
  }
}

type CardFields = Pick<
  Post,
  | 'id'
  | 'slug'
  | 'title'
  | 'titleEn'
  | 'bodyEn'
  | 'publishedAt'
  | 'excerpt'
  | 'excerptEn'
  | 'category'
  | 'cover'
>

function postFields(post: CardFields, origin: string, english: boolean) {
  return {
    id: post.id,
    slug: post.slug ?? '',
    title: (english ? post.titleEn : post.title) ?? '',
    publishedAt: post.publishedAt ?? null,
    excerpt: (english ? post.excerptEn : post.excerpt) || null,
    cover: toMediaDTO(post.cover, origin),
  }
}

export function toPostCardDTO(post: CardFields, origin: string, lang?: Language): PostCardDTO {
  const category = categoryDTO(post.category, lang)
  if (!category) throw new Error('Missing published post category')
  return { ...postFields(post, origin, lang === 'en' && translated(post)), category }
}

export function toPostDTO(post: Post, origin: string, lang?: Language, preview = false): PostDTO {
  const english = lang === 'en' && (preview || translated(post))
  return {
    ...postFields(post, origin, english),
    category: categoryDTO(post.category, lang),
    _status: post._status === 'published' ? 'published' : 'draft',
    html: html(english ? post.bodyEn : post.body, origin, lang),
    ...localizedSEO(post, origin, english, lang),
  }
}

export function toSiteSettingsDTO(
  settings: SiteSetting,
  origin: string,
  lang?: Language,
): SiteSettingsDTO {
  const text = (zh?: string | null, en?: string | null) =>
    (lang === 'en' && en?.trim()) || zh || null
  const localizedLink = (item: LinkFields) => link(item, lang)
  return {
    siteName: text(settings.siteName, settings.siteNameEn),
    description: text(settings.description, settings.descriptionEn),
    logo: toMediaDTO(settings.logo, origin),
    shareImage: toMediaDTO(settings.shareImage, origin),
    navigation: (settings.navigation ?? []).map((item) => ({
      ...localizedLink(item),
      children: (item.children ?? []).map(localizedLink),
    })),
    footerLinks: (settings.footerLinks ?? []).map(localizedLink),
    socialLinks: (settings.socialLinks ?? []).map(localizedLink),
    copyright: text(settings.copyright, settings.copyrightEn),
    email: settings.email ?? null,
    phone: settings.phone ?? null,
    address: text(settings.address, settings.addressEn),
  }
}
