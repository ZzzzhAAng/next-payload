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
import { isPageSlug, isSiteLink, pagePath } from '@repo/types/page'

import { imageMimeTypes } from '../collections/Media'
import type { Category, Media, Post, Page, SiteSetting } from '../payload-types'

type Upload = null | number | Media | undefined

// A replacement can keep the filename. Version the source URL as well as
// expiring the page so both browsers and the Next image cache see the new file.
function mediaURL(media: Media, origin: string) {
  if (!media.url) return null
  const source = new URL(media.url, origin)
  if (!source.pathname.startsWith('/api/media/file/')) return null
  const url = new URL(source.pathname + source.search, origin)
  if (media.updatedAt) url.searchParams.set('v', media.updatedAt)
  return url.toString()
}

export const toMediaDTO = (media: Upload, origin: string): MediaDTO | null => {
  if (!media || typeof media !== 'object' || !imageMimeTypes.includes(media.mimeType ?? '')) {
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

function publicLink(node: SerializedLinkNode) {
  const doc = node.fields.doc
  if (doc?.relationTo !== 'pages' || !doc.value || typeof doc.value !== 'object') return null
  const { slug, _status } = doc.value
  return _status === 'published' && isPageSlug(slug) ? pagePath(slug) : null
}

const converters =
  (origin: string): HTMLConvertersFunction =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    link: (args) => {
      const { node, nodesToHTML } = args
      const internal = node.fields.linkType === 'internal'
      const href = internal ? publicLink(node) : node.fields.url
      // Preserve formatting if the target is missing, unpublished or unsupported.
      if (!href) return nodesToHTML({ nodes: node.children }).join('')
      const link = internal
        ? LinkHTMLConverter({ internalDocToHref: () => href }).link
        : defaultConverters.link
      if (typeof link !== 'function') return nodesToHTML({ nodes: node.children }).join('')
      // Also preserve manually entered, root-relative file links from older content.
      if (!internal && href.startsWith('/api/media/')) {
        const fields = { ...node.fields, url: new URL(href, origin).toString() }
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

function html(value: unknown, origin: string) {
  if (!value) return ''
  return convertLexicalToHTML({
    data: value as SerializedEditorState,
    converters: converters(origin),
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

const categoryDTO = (category?: Category | number | null): CategoryDTO | null =>
  category && typeof category === 'object'
    ? { id: category.id, title: category.title, slug: category.slug }
    : null

type LinkFields = { label: string; href: string }
function link({ label, href }: LinkFields): LinkDTO {
  return { label: label ?? '', href: isSiteLink(href) ? href : '' }
}

const toBlockDTO = (block: NonNullable<Page['content']>[number], origin: string): BlockDTO => {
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
        html: html(block.richText, origin),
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
          href: isSiteLink(card.href) ? card.href : null,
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
        link: link(block),
      }
    case 'postList':
      return {
        blockType: block.blockType,
        heading: block.heading ?? '',
        category: categoryDTO(block.category),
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

export const toPageDTO = (page: Page, origin: string): PageDTO => ({
  id: page.id,
  title: page.title ?? '',
  slug: page.slug,
  _status: page._status === 'published' ? 'published' : 'draft',
  seo: toSEO(page.seo, origin),
  content: (page.content ?? []).map((block) => toBlockDTO(block, origin)),
})

type CardFields = Pick<
  Post,
  'id' | 'slug' | 'title' | 'publishedAt' | 'excerpt' | 'category' | 'cover'
>

function postFields(post: CardFields, origin: string) {
  return {
    id: post.id,
    slug: post.slug ?? '',
    title: post.title ?? '',
    publishedAt: post.publishedAt ?? null,
    excerpt: post.excerpt ?? null,
    cover: toMediaDTO(post.cover, origin),
  }
}

export function toPostCardDTO(post: CardFields, origin: string): PostCardDTO {
  const category = categoryDTO(post.category)
  if (!category) throw new Error('Missing published post category')
  return { ...postFields(post, origin), category }
}

export const toPostDTO = (post: Post, origin: string): PostDTO => ({
  ...postFields(post, origin),
  category: categoryDTO(post.category),
  _status: post._status === 'published' ? 'published' : 'draft',
  html: html(post.body, origin),
  seo: toSEO(post.seo, origin),
})

export const toSiteSettingsDTO = (settings: SiteSetting, origin: string): SiteSettingsDTO => ({
  siteName: settings.siteName ?? null,
  description: settings.description ?? null,
  logo: toMediaDTO(settings.logo, origin),
  shareImage: toMediaDTO(settings.shareImage, origin),
  navigation: (settings.navigation ?? []).map((item) => ({
    ...link(item),
    children: (item.children ?? []).map(link),
  })),
  footerLinks: (settings.footerLinks ?? []).map(link),
  socialLinks: (settings.socialLinks ?? []).map(link),
  copyright: settings.copyright ?? null,
  email: settings.email ?? null,
  phone: settings.phone ?? null,
  address: settings.address ?? null,
})
