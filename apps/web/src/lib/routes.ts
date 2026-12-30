import {
  HOME_SLUG,
  isLanguage,
  isPagePath,
  isPageSlug,
  localizedPath,
  pagePath,
  positiveInteger,
  postPath,
  postsPath,
  type Language,
} from '@repo/types/page'
import { permanentRedirect } from 'next/navigation'
import { getCategories, getPage, getPost, getPosts } from './api'

export type Query = Record<string, string | string[] | undefined>

function decode(segment: string) {
  let decoded: string
  try {
    decoded = decodeURIComponent(segment)
  } catch {
    return null
  }
  // Never let a percent-encoded slash create another path level.
  if (decoded.includes('/')) return null
  return decoded
}

async function articles(lang: Language, parts: string[], query: Query) {
  if (parts.length > 2 || !parts.every(isPageSlug)) return null
  const [category, slug] = parts
  if (slug) {
    const post = await getPost(lang, category, slug)
    if (!post) return null
    return { kind: 'article' as const, content: post, path: postPath(category, slug) }
  }
  const page = query.page === undefined ? 1 : positiveInteger(query.page, 1_000_000)
  if (!page) return null
  const [categories, list] = await Promise.all([
    getCategories(lang),
    getPosts(lang, category, page),
  ])
  const current = categories.find((item) => item.slug === category)
  if (!list || (category && !current)) return null
  const path = postsPath(category)
  const title = current?.title || (lang === 'en' ? 'All articles' : '全部文章')
  const suffix = lang === 'en' ? `Page ${page}` : `第 ${page} 页`
  return {
    kind: 'index' as const,
    categories,
    current,
    list,
    basePath: path,
    path: page > 1 ? `${path}?page=${page}` : path,
    content: { title: page > 1 ? `${title} · ${suffix}` : title },
  }
}

async function lookup(lang: Language, parts: string[], query: Query) {
  if (parts[0] === 'posts') return articles(lang, parts.slice(1), query)
  if (parts[0] === 'preview' && parts.length === 1)
    return { kind: 'preview' as const, path: '/preview', query }
  const slug = parts.length ? parts.join('/') : HOME_SLUG
  if (!isPagePath(slug)) return null
  const page = await getPage(slug, lang)
  if (!page) {
    if (slug === HOME_SLUG) return { kind: 'empty' as const, path: '/' }
    return null
  }
  return { kind: 'page' as const, content: page, path: pagePath(slug) }
}

export async function resolveRoute({ params, searchParams }: PageProps<'/[[...segments]]'>) {
  const { segments = [] } = await params
  const query = await searchParams
  const prefix = segments[0]
  const lang: Language = isLanguage(prefix) ? prefix : 'zh'
  const parts = isLanguage(prefix) ? segments.slice(1) : segments
  const decoded = parts.map(decode)
  if (!decoded.every((s): s is string => s !== null)) return null
  const result = await lookup(lang, decoded, query)
  if (!result) return null
  // Validate before redirecting so deleted and withdrawn legacy URLs return an actual 404.
  if (!isLanguage(prefix)) {
    const params = new URLSearchParams()
    for (const [key, values] of Object.entries(query)) {
      for (const value of Array.isArray(values) ? values : [values])
        if (value !== undefined) params.append(key, value)
    }
    const path = localizedPath(result.path.split('?')[0], lang)
    permanentRedirect(params.size ? `${path}?${params}` : path)
  }
  return { lang, result }
}
