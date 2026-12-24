import 'server-only'

import type { PageDTO, SiteSettingsDTO } from '@repo/types'
import { cacheLife, cacheTag } from 'next/cache'

const DEFAULT_CMS_API_URL = 'http://localhost:3000/api'

const EMPTY_SITE_SETTINGS: SiteSettingsDTO = {
  siteName: { zh: '', en: '' },
  siteDescription: { zh: null, en: null },
  logoUrl: null,
  email: null,
  phone: null,
  socialLinks: { twitter: null, linkedin: null, github: null },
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
  cacheLife('max')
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

export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  'use cache'
  cacheLife('max')
  cacheTag('site-settings')

  try {
    return (await request<SiteSettingsDTO>('/globals/site-settings/dto')) ?? EMPTY_SITE_SETTINGS
  } catch (error) {
    console.error('[cms] failed to fetch site settings', error)
    return EMPTY_SITE_SETTINGS
  }
}
