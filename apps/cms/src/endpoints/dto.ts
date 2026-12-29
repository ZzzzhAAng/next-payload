import type { SerializedLinkNode } from '@payloadcms/richtext-lexical'
import {
  convertLexicalToHTML,
  LinkHTMLConverter,
  type HTMLConvertersFunction,
} from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { BlockDTO, MediaDTO, PageDTO, SiteSettingsDTO } from '@repo/types'
import { isPageSlug, pagePath } from '@repo/types/page'

import { imageMimeTypes } from '../collections/Media'
import type {
  HeroBlock,
  Media,
  MediaBlock,
  Page,
  RichTextSectionBlock,
  SiteSetting,
} from '../payload-types'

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

const toBlockDTO = (
  block: HeroBlock | MediaBlock | RichTextSectionBlock,
  origin: string,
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
        html: convertLexicalToHTML({
          data: block.richText as unknown as SerializedEditorState,
          converters: converters(origin),
          disableContainer: true,
        }),
      }
    case 'mediaBlock':
      return {
        blockType: 'mediaBlock',
        media: toMediaDTO(block.media, origin),
        caption: block.caption ?? null,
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
  content: (page.content ?? []).map((block) => toBlockDTO(block, origin)),
})

export const toSiteSettingsDTO = (settings: SiteSetting): SiteSettingsDTO => ({
  siteName: settings.siteName ?? null,
})
