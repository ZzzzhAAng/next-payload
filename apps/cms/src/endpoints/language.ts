import { isLanguage, type Language } from '@repo/types/page'
import { APIError, type PayloadRequest } from 'payload'
import type { Page, Post } from '../payload-types'

// Older consumers without a language parameter keep their original, unprefixed links.
export function requestedLanguage(req: PayloadRequest) {
  const values = req.searchParams.getAll('lang')
  if (!values.length) return undefined
  if (values.length !== 1 || !isLanguage(values[0])) throw new APIError('Invalid language.', 400)
  return values[0]
}

// An empty Lexical paragraph is the editor's default value, not a translation.
function hasBody(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false
  if ('text' in node && typeof node.text === 'string') return !!node.text.trim()
  if ('type' in node && node.type === 'upload') return true
  return 'children' in node && Array.isArray(node.children) && node.children.some(hasBody)
}

type Translation = Pick<Page, 'titleEn' | 'contentEn'> & Pick<Post, 'bodyEn'>
export function translated(doc: Translation) {
  if (!doc.titleEn?.trim()) return false
  if (doc.contentEn) {
    return doc.contentEn.some(
      (block) => block.blockType !== 'richTextSection' || hasBody(block.richText?.root),
    )
  }
  return hasBody(doc.bodyEn?.root)
}

export function indexableLanguages(doc: Translation & Pick<Page, '_status' | 'seo' | 'seoEn'>) {
  const available: Language[] = []
  if (doc._status === 'published') {
    if (!doc.seo?.noIndex) available.push('zh')
    if (translated(doc) && !doc.seoEn?.noIndex) available.push('en')
  }
  return available
}
