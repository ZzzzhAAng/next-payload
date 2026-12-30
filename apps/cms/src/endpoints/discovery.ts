import type { DiscoveryBatch, DiscoveryEntry } from '@repo/types'
import { isPagePath, isPageSlug, pagePath, positiveInteger, postPath } from '@repo/types/page'
import type { Endpoint } from 'payload'
import { indexableLanguages } from './language'

const select = {
  slug: true,
  title: true,
  titleEn: true,
  updatedAt: true,
  _status: true,
  seo: { noIndex: true },
  seoEn: { noIndex: true },
} as const

// Advance by the last scanned ID, even if an entire batch was marked noindex.
export const discovery: Endpoint = {
  path: '/discovery',
  method: 'get',
  handler: async ({ payload, searchParams }) => {
    const kind = searchParams.get('kind')
    const after = positiveInteger(searchParams.get('after'))
    if ((kind !== 'pages' && kind !== 'posts') || (searchParams.has('after') && !after)) {
      return Response.json({ message: 'Invalid collection or cursor.' }, { status: 400 })
    }
    const options = {
      where: { id: { greater_than: after ?? 0 }, _status: { equals: 'published' } },
      draft: false,
      depth: 1,
      populate: {
        media: { url: true, filename: true, mimeType: true },
        pages: { slug: true, _status: true },
        categories: { slug: true },
      } as const,
      overrideAccess: false,
      sort: 'id',
      limit: 100,
    }
    const result =
      kind === 'pages'
        ? await payload.find({
            ...options,
            collection: 'pages',
            select: { ...select, content: true, contentEn: true },
          })
        : await payload.find({
            ...options,
            collection: 'posts',
            select: { ...select, category: true, body: true, bodyEn: true },
          })
    const entries: DiscoveryEntry[] = []
    for (const doc of result.docs) {
      let path: string
      if ('category' in doc) {
        const category = doc.category
        if (
          !category ||
          typeof category !== 'object' ||
          !isPageSlug(category.slug) ||
          !isPageSlug(doc.slug)
        )
          continue
        path = postPath(category.slug, doc.slug)
      } else {
        if (!isPagePath(doc.slug)) continue
        path = pagePath(doc.slug)
      }
      const languages = indexableLanguages(doc)
      if (!languages.length) continue
      const titles: DiscoveryEntry['titles'] = {}
      for (const lang of languages) titles[lang] = lang === 'en' ? doc.titleEn?.trim() : doc.title
      entries.push({ path, updatedAt: doc.updatedAt, titles })
    }
    const next = result.hasNextPage ? (result.docs.at(-1)?.id ?? null) : null
    return Response.json({ entries, next } satisfies DiscoveryBatch, {
      headers: { 'Cache-Control': 'no-store' },
    })
  },
}
