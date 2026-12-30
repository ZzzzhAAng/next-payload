import 'server-only'

import type { ContentRevisions, LocalizedContent, SiteSettingsDTO } from '@repo/types'
import {
  pageSchema,
  postSchema,
  settingsSchema,
  countsSchema,
  listSchema,
  discoverySchema,
  revisionsSchema,
} from '@repo/types/schema'
import { type Language, pageTag, postsPerPage } from '@repo/types/page'
import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import { cache } from 'react'

const CMS_TIMEOUT_MS = 5_000
const cmsAPIURL = () =>
  (process.env.PAYLOAD_API_URL ?? 'http://localhost:3000/api').replace(/\/+$/, '')

type Schema<T> = { parse: (input: unknown) => T }

async function request<T>(url: string, schema: Schema<T>, cookie?: string): Promise<T | null> {
  const response = await fetch(url, {
    // Cache validated DTOs only. Even a 200 response may contain an invalid body.
    cache: 'no-store',
    headers: { Accept: 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    signal: AbortSignal.timeout(CMS_TIMEOUT_MS),
  })

  if (response.status === 404) return null
  if (!response.ok) throw new Error(`CMS request failed (${response.status})`)

  return schema.parse(await response.json())
}

function pageURL(slug: string, lang: Language) {
  const path = slug.includes('/')
    ? `by-path?slug=${encodeURIComponent(slug)}&`
    : `slug/${encodeURIComponent(slug)}?`
  return `${cmsAPIURL()}/pages/${path}lang=${lang}`
}

// A request shares one revision read across metadata, layout and content.
// An obsolete fetch, including a negative lookup, can only populate its old key.
const revisions = cache(async () => {
  await connection()
  return request(cmsAPIURL() + '/content-revisions', revisionsSchema)
})

async function published<T>(
  url: string,
  schema: Schema<T>,
  scope: Exclude<keyof ContentRevisions, 'version'>,
  tags: string[],
  match: 'required' | ((data: T) => boolean),
) {
  const versions = await revisions()
  const read = async () => {
    const result = await request(url, schema)
    if (result === null) {
      if (match === 'required') throw new Error('Missing CMS data')
      return null
    }
    if (match !== 'required' && !match(result)) throw new Error('Unexpected public CMS response')
    return result
  }
  // A phase-two CMS returns 404 for the revisions endpoint. During rollout
  // serve its validated response directly, without sharing a persistent key.
  if (!versions) return read()
  return unstable_cache(read, ['content-v1', url, scope, versions[scope]], {
    tags,
    revalidate: scope === 'settings' ? 60 : 30,
  })()
}

function matchesLanguage(doc: LocalizedContent, lang: Language) {
  return (
    doc.contentLanguage === lang ||
    (lang === 'en' && doc.contentLanguage === 'zh' && !doc.indexableLanguages.includes('en'))
  )
}

export const getPage = cache(async (slug: string, lang: Language) =>
  published(
    pageURL(slug, lang),
    pageSchema,
    'pages',
    ['pages', pageTag(slug)],
    (page) => page.slug === slug && page._status === 'published' && matchesLanguage(page, lang),
  ),
)

export async function getDraftPage(target: string | number, cookie: string, lang: Language) {
  const url =
    typeof target === 'number'
      ? `${cmsAPIURL()}/pages/preview/${target}?lang=${lang}`
      : `${pageURL(target, lang)}&draft=true`
  const page = await request(url, pageSchema, cookie)
  if (!page || (typeof target === 'number' ? page.id : page.slug) !== target) return null
  return page
}

export const getSiteSettings = cache(async (lang: Language): Promise<SiteSettingsDTO> => {
  try {
    const settings = await published(
      `${cmsAPIURL()}/globals/site-settings/dto?lang=${lang}`,
      settingsSchema,
      'settings',
      ['site-settings'],
      'required',
    )
    if (settings) return settings
  } catch (error) {
    console.error('[cms] failed to fetch site settings', error)
  }
  // The fallback lasts only for this render.
  return { siteName: null }
})

export const getCategories = cache(async (lang: Language) => {
  const counts = await published(
    `${cmsAPIURL()}/categories/counts?lang=${lang}`,
    countsSchema,
    'posts',
    ['posts'],
    'required',
  )
  if (!counts) throw new Error('Category data unavailable')
  return counts
})

// Cache lists separately from their embedding page.
export const getPosts = cache(
  async (lang: Language, category?: string, page = 1, limit = postsPerPage) => {
    const query = new URLSearchParams({ lang, page: String(page), limit: String(limit) })
    if (category) query.set('category', category)
    return published(
      `${cmsAPIURL()}/posts/list?${query}`,
      listSchema,
      'posts',
      ['posts'],
      (list) =>
        list.page === page &&
        list.docs.length <= limit &&
        list.docs.every((post) => !category || post.category.slug === category),
    )
  },
)

export const getPost = cache(async (lang: Language, category: string, slug: string) =>
  published(
    `${cmsAPIURL()}/posts/slug/${encodeURIComponent(category)}/${encodeURIComponent(slug)}?lang=${lang}`,
    postSchema,
    'posts',
    ['posts', 'pages'],
    (post) =>
      post._status === 'published' &&
      post.category?.slug === category &&
      post.slug === slug &&
      matchesLanguage(post, lang),
  ),
)

export async function getDraftPost(id: number, cookie: string, lang: Language) {
  const post = await request(`${cmsAPIURL()}/posts/preview/${id}?lang=${lang}`, postSchema, cookie)
  return post?.id === id ? post : null
}

export async function* discover() {
  for (const kind of ['pages', 'posts']) {
    let after = 0
    for (;;) {
      const cursor = after ? `&after=${after}` : ''
      const batch = await request(`${cmsAPIURL()}/discovery?kind=${kind}${cursor}`, discoverySchema)
      if (!batch) throw new Error('Discovery data unavailable')
      yield* batch.entries
      if (batch.next === null) break
      if (batch.next <= after) throw new Error('Invalid discovery cursor')
      after = batch.next
    }
  }
}
