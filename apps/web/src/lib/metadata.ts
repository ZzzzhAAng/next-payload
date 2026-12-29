import { pagePath } from '@repo/types/page'
import type { Metadata } from 'next'

import { getPage, getSiteSettings } from './api'

export async function pageMetadata(slug: string): Promise<Metadata> {
  const [page, { siteName }] = await Promise.all([getPage(slug), getSiteSettings()])
  if (!page) {
    return { title: siteName || 'next-payload', robots: { index: false } }
  }

  const title = page.title.trim() || siteName || 'next-payload'
  const siteURL = process.env.SITE_URL
  return {
    title: siteName && siteName !== title ? `${title} | ${siteName}` : title,
    alternates: siteURL ? { canonical: new URL(pagePath(slug), siteURL) } : undefined,
  }
}
