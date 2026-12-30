import 'server-only'

import type { CategoryCountDTO, PageDTO, PostDTO, PostListDTO, SiteSettingsDTO } from '@repo/types'
import { pageTag, postsPerPage } from '@repo/types/page'
import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import { cache } from 'react'

const CMS_TIMEOUT_MS = 5_000
const cmsAPIURL = () =>
  (process.env.PAYLOAD_API_URL ?? 'http://localhost:3000/api').replace(/\/+$/, '')

async function request<T>(url: string, cookie?: string): Promise<T | null> {
  const response = await fetch(url, {
    // Cache validated DTOs only. Even a 200 response may contain an invalid body.
    cache: 'no-store',
    headers: { Accept: 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    signal: AbortSignal.timeout(CMS_TIMEOUT_MS),
  })

  if (response.status === 404) return null
  if (!response.ok) throw new Error(`CMS request failed (${response.status})`)

  const data: unknown = await response.json()
  if (!data || typeof data !== 'object') throw new Error('Invalid CMS response')
  return data as T
}

// Metadata and the page must use the same snapshot, including on a cache miss.
export const getPage = cache(async (slug: string): Promise<PageDTO | null> => {
  // Never materialize a CMS-dependent page at build time.
  await connection()
  const url = `${cmsAPIURL()}/pages/slug/${encodeURIComponent(slug)}`

  return unstable_cache(
    async () => {
      const page = await request<PageDTO>(url)
      if (page === null) return null
      if (
        page.slug !== slug ||
        page._status !== 'published' ||
        typeof page.title !== 'string' ||
        !Array.isArray(page.content)
      ) {
        throw new Error('Unexpected public page DTO')
      }
      return page
    },
    [url],
    { revalidate: 30, tags: ['pages', pageTag(slug)] },
  )()
})

export async function getDraftPage(slug: string, cookie: string) {
  return request<PageDTO>(
    `${cmsAPIURL()}/pages/slug/${encodeURIComponent(slug)}?draft=true`,
    cookie,
  )
}

const cachedSiteSettings = unstable_cache(
  async (url: string): Promise<SiteSettingsDTO> => {
    const settings = await request<SiteSettingsDTO>(url)
    if (!settings || (settings.siteName !== null && typeof settings.siteName !== 'string')) {
      throw new Error('Unexpected site settings DTO')
    }
    return settings
  },
  ['site-settings'],
  { revalidate: 60, tags: ['site-settings'] },
)

// Deduplicate the layout and homepage reads. The fallback lives only for this render.
export const getSiteSettings = cache(async (): Promise<SiteSettingsDTO> => {
  await connection()
  try {
    return await cachedSiteSettings(`${cmsAPIURL()}/globals/site-settings/dto`)
  } catch (error) {
    console.error('[cms] failed to fetch site settings', error)
    return { siteName: null }
  }
})

// One post change can affect both categories, counts and any embedded list.
// Cache the list separately from the page so embeds never retain a stale copy.
async function articleData<T>(
  path: string,
  validate: (data: T) => boolean,
  tags: string[] = ['posts'],
) {
  await connection()
  const url = cmsAPIURL() + path
  return unstable_cache(
    async () => {
      const data = await request<T>(url)
      if (data !== null && !validate(data)) throw new Error('Unexpected article DTO')
      return data
    },
    [url],
    { revalidate: 30, tags },
  )()
}

export const getCategories = cache(async () => {
  const data = await articleData<CategoryCountDTO[]>(
    '/categories/counts',
    (items) =>
      Array.isArray(items) &&
      items.every((item) => typeof item.slug === 'string' && Number.isInteger(item.count)),
  )
  if (!data) throw new Error('Category data unavailable')
  return data
})

export const getPosts = cache(async (category?: string, page = 1, limit = postsPerPage) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (category) query.set('category', category)
  return articleData<PostListDTO>(
    `/posts/list?${query}`,
    (list) =>
      list.page === page &&
      Number.isInteger(list.totalDocs) &&
      Number.isInteger(list.totalPages) &&
      Array.isArray(list.docs) &&
      list.docs.every(
        (post) =>
          typeof post.slug === 'string' &&
          typeof post.category?.slug === 'string' &&
          (!category || post.category.slug === category),
      ),
  )
})

export const getPost = cache(async (category: string, slug: string) =>
  articleData<PostDTO>(
    `/posts/slug/${encodeURIComponent(category)}/${encodeURIComponent(slug)}`,
    (post) =>
      post._status === 'published' &&
      post.category?.slug === category &&
      post.slug === slug &&
      typeof post.html === 'string',
    // A linked page may be renamed or withdrawn without editing this article.
    ['posts', 'pages'],
  ),
)

export const getDraftPost = (id: number, cookie: string) =>
  request<PostDTO>(`${cmsAPIURL()}/posts/preview/${id}`, cookie)
