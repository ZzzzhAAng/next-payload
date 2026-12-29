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

const DEFAULT_CMS_API_URL = 'http://localhost:3000/api'

// CMS hooks expire these entries immediately. Refresh hourly if a hook is missed.
const REVALIDATE_SECONDS = 3600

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

async function request<T>(path: string, tags: string[]): Promise<T | null> {
  const response = await fetch(`${cmsAPIURL()}${path}`, {
    headers: { Accept: 'application/json' },
    next: { tags, revalidate: REVALIDATE_SECONDS },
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
  try {
    return await request<PageDTO>(`/pages/slug/${encodeURIComponent(slug)}`, [
      'pages',
      `page:${slug}`,
    ])
  } catch (error) {
    console.error(`[cms] failed to fetch page "${slug}"`, error)
    return null
  }
}

export async function getPost(slug: string): Promise<PostDTO | null> {
  try {
    // Category changes can invalidate a previously correct detail URL.
    return await request<PostDTO>(`/posts/slug/${encodeURIComponent(slug)}`, [
      'posts',
      'categories',
      `post:${slug}`,
    ])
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
  const tags = ['posts', 'categories']
  if (query.category) tags.push(`posts:category:${query.category}`)

  const params = new URLSearchParams()

  if (query.category) params.set('category', query.category)
  if (query.page && query.page > 1) params.set('page', String(query.page))
  if (query.limit) params.set('limit', String(query.limit))

  const search = params.toString()

  try {
    return (
      (await request<PostListDTO>(`/posts/list${search ? `?${search}` : ''}`, tags)) ??
      EMPTY_POST_LIST
    )
  } catch (error) {
    console.error('[cms] failed to fetch posts', error)
    return EMPTY_POST_LIST
  }
}

export async function getCategories(): Promise<CategoryDTO[]> {
  try {
    return (await request<CategoryDTO[]>('/categories/dto', ['categories'])) ?? []
  } catch (error) {
    console.error('[cms] failed to fetch categories', error)
    return []
  }
}

export async function getNavigation(): Promise<NavigationDTO> {
  try {
    return (
      (await request<NavigationDTO>('/globals/navigation/dto', ['navigation'])) ?? EMPTY_NAVIGATION
    )
  } catch (error) {
    console.error('[cms] failed to fetch navigation', error)
    return EMPTY_NAVIGATION
  }
}

/** Slugs + updatedAt + noindex flags for /sitemap.xml. */
export async function getSitemapData(): Promise<SitemapDataDTO> {
  try {
    return (
      (await request<SitemapDataDTO>('/sitemap-data', ['pages', 'posts', 'categories'])) ??
      EMPTY_SITEMAP_DATA
    )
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
  try {
    return (
      (await request<SiteSettingsDTO>('/globals/site-settings/dto', ['site-settings'])) ??
      EMPTY_SITE_SETTINGS
    )
  } catch (error) {
    console.error('[cms] failed to fetch site settings', error)
    return EMPTY_SITE_SETTINGS
  }
}
