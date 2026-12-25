import 'server-only'

import type {
  CategoryDTO,
  NavigationDTO,
  PageDTO,
  PostDTO,
  PostListDTO,
  SiteSettingsDTO,
  SitemapDataDTO,
} from '@repo/types'
import { cacheLife, cacheTag } from 'next/cache'

const DEFAULT_CMS_API_URL = 'http://localhost:3000/api'

/**
 * Content is invalidated on demand by CMS hooks (`revalidateTag`). These finite
 * windows are a safety net in case a webhook is missed: after an hour the next
 * request refreshes in the background, and after a day it rebuilds.
 */
const CONTENT_CACHE_LIFE = { stale: 300, revalidate: 3600, expire: 86400 } as const

const EMPTY_NAVIGATION: NavigationDTO = { items: [] }

const EMPTY_POST_LIST: PostListDTO = {
  docs: [],
  page: 1,
  totalPages: 0,
  totalDocs: 0,
}

const EMPTY_SITEMAP_DATA: SitemapDataDTO = { pages: [], posts: [] }

const EMPTY_SITE_SETTINGS: SiteSettingsDTO = {
  siteName: { zh: '', en: '' },
  siteDescription: { zh: null, en: null },
  logoUrl: null,
  email: null,
  phone: null,
  socialLinks: { twitter: null, linkedin: null, github: null, huggingface: null },
  footerCopyright: { zh: null, en: null },
}

const cmsAPIURL = () =>
  (process.env.PAYLOAD_API_URL ?? DEFAULT_CMS_API_URL).replace(/\/+$/, '')

async function request<T>(path: string): Promise<T | null> {
  const response = await fetch(`${cmsAPIURL()}${path}`, {
    headers: { Accept: 'application/json' },
  })

  if (response.status === 404) {
    return null
  }

  if (!response.ok) {
    throw new Error(`CMS request failed (${response.status}): ${path}`)
  }

  return (await response.json()) as T
}

export async function getPage(slug: string): Promise<PageDTO | null> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('pages', `page:${slug}`)

  try {
    const page = await request<PageDTO>(`/pages/slug/${encodeURIComponent(slug)}`)

    if (page) {
      cacheTag(`page:${page.id}`)
    }

    return page
  } catch (error) {
    console.error(`[cms] failed to fetch page "${slug}"`, error)
    return null
  }
}

export async function getPost(slug: string): Promise<PostDTO | null> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('posts', `post:${slug}`)

  try {
    const post = await request<PostDTO>(`/posts/slug/${encodeURIComponent(slug)}`)

    if (post) {
      cacheTag(`post:${post.id}`)

      if (post.category) {
        cacheTag(`posts:category:${post.category.slug}`)
      }
    }

    return post
  } catch (error) {
    console.error(`[cms] failed to fetch post "${slug}"`, error)
    return null
  }
}

export type PostsQuery = {
  /** Category slug, e.g. `news`. */
  category?: string
  page?: number
  limit?: number
}

/** Published posts list (newest first), optionally filtered by category. */
export async function getPosts(query: PostsQuery = {}): Promise<PostListDTO> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('posts')

  if (query.category) {
    cacheTag(`posts:category:${query.category}`)
  }

  const params = new URLSearchParams()

  if (query.category) params.set('category', query.category)
  if (query.page && query.page > 1) params.set('page', String(query.page))
  if (query.limit) params.set('limit', String(query.limit))

  const search = params.toString()

  try {
    return (
      (await request<PostListDTO>(`/posts/list${search ? `?${search}` : ''}`)) ??
      EMPTY_POST_LIST
    )
  } catch (error) {
    console.error('[cms] failed to fetch posts', error)
    return EMPTY_POST_LIST
  }
}

export async function getCategories(): Promise<CategoryDTO[]> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('categories')

  try {
    return (await request<CategoryDTO[]>('/categories/dto')) ?? []
  } catch (error) {
    console.error('[cms] failed to fetch categories', error)
    return []
  }
}

export async function getNavigation(): Promise<NavigationDTO> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('navigation')

  try {
    return (await request<NavigationDTO>('/globals/navigation/dto')) ?? EMPTY_NAVIGATION
  } catch (error) {
    console.error('[cms] failed to fetch navigation', error)
    return EMPTY_NAVIGATION
  }
}

/** Slugs + updatedAt + noindex flags for /sitemap.xml. */
export async function getSitemapData(): Promise<SitemapDataDTO> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('pages', 'posts', 'categories')

  try {
    return (await request<SitemapDataDTO>('/sitemap-data')) ?? EMPTY_SITEMAP_DATA
  } catch (error) {
    console.error('[cms] failed to fetch sitemap data', error)
    return EMPTY_SITEMAP_DATA
  }
}

/**
 * Preview helper: fetch a page (including its draft) using the CMS auth cookie.
 * It is intentionally uncached and must only be called from preview routes.
 */
export async function getDraftPage(slug: string, cookie: string): Promise<PageDTO | null> {
  const response = await fetch(
    `${cmsAPIURL()}/pages/slug/${encodeURIComponent(slug)}?draft=true`,
    {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        Cookie: cookie,
      },
    },
  )

  if (response.status === 404) {
    return null
  }

  if (!response.ok) {
    console.error(`[cms] failed to fetch draft page "${slug}" (${response.status})`)
    return null
  }

  return (await response.json()) as PageDTO
}

/** Preview helper for posts; same cookie / no-store rules as `getDraftPage`. */
export async function getDraftPost(slug: string, cookie: string): Promise<PostDTO | null> {
  const response = await fetch(
    `${cmsAPIURL()}/posts/slug/${encodeURIComponent(slug)}?draft=true`,
    {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        Cookie: cookie,
      },
    },
  )

  if (response.status === 404) {
    return null
  }

  if (!response.ok) {
    console.error(`[cms] failed to fetch draft post "${slug}" (${response.status})`)
    return null
  }

  return (await response.json()) as PostDTO
}

export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  'use cache'
  cacheLife(CONTENT_CACHE_LIFE)
  cacheTag('site-settings')

  try {
    return (await request<SiteSettingsDTO>('/globals/site-settings/dto')) ?? EMPTY_SITE_SETTINGS
  } catch (error) {
    console.error('[cms] failed to fetch site settings', error)
    return EMPTY_SITE_SETTINGS
  }
}
