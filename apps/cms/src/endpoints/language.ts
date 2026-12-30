import { isLanguage, isSiteLink, type Language } from '@repo/types/page'
import { APIError, type PayloadRequest } from 'payload'
import { usableImage, usableUpload } from '../utilities/media'
import type { Page, Post } from '../payload-types'

// Older consumers without a language parameter keep their original, unprefixed links.
export function requestedLanguage(req: PayloadRequest) {
  const values = req.searchParams.getAll('lang')
  if (!values.length) return undefined
  if (values.length !== 1 || !isLanguage(values[0])) throw new APIError('Invalid language.', 400)
  return values[0]
}

// An empty paragraph or an unresolved upload renders no content.
function hasBody(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false
  if ('type' in node && node.type === 'upload')
    return (
      'relationTo' in node &&
      node.relationTo === 'media' &&
      'value' in node &&
      usableUpload(node.value)
    )
  if ('text' in node && typeof node.text === 'string') return !!node.text.trim()
  return 'children' in node && Array.isArray(node.children) && node.children.some(hasBody)
}

function hasBlock(block: NonNullable<Page['content']>[number]): boolean {
  switch (block.blockType) {
    case 'mediaBlock':
      return usableImage(block.media)
    case 'richTextSection':
      return hasBody(block.richText?.root)
    case 'hero':
      return !!(block.heading?.trim() || block.subheading?.trim() || usableImage(block.image))
    case 'video':
      return isSiteLink(block.src)
    case 'cardGrid':
      return !!block.cards?.some(
        (card) => card.title?.trim() || card.description?.trim() || usableImage(card.image),
      )
    case 'stats':
      return !!block.items?.some((item) => item.label?.trim() || item.value?.trim())
    case 'faq':
      return !!block.items?.some((item) => item.question?.trim() || item.answer?.trim())
    case 'postList':
    case 'callToAction':
    case 'contactForm':
      return !!block.heading?.trim()
  }
}

type Translation = Pick<Page, 'titleEn' | 'contentEn'> & Pick<Post, 'bodyEn'>
function available(title?: string | null, content?: Page['content'], body?: Post['bodyEn']) {
  return !!title?.trim() && (content?.some(hasBlock) ?? hasBody(body?.root))
}

export function translated(doc: Translation) {
  return available(doc.titleEn, doc.contentEn, doc.bodyEn)
}

type Discoverable = Translation &
  Pick<Page, 'title' | 'content' | '_status' | 'seo' | 'seoEn'> &
  Partial<Pick<Post, 'body'>>
export function indexableLanguages(doc: Discoverable) {
  const languages: Language[] = []
  if (doc._status === 'published') {
    if (available(doc.title, doc.content, doc.body) && !doc.seo?.noIndex) languages.push('zh')
    if (translated(doc) && !doc.seoEn?.noIndex) languages.push('en')
  }
  return languages
}
