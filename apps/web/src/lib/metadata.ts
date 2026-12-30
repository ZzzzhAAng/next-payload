import type { MediaDTO, SEODTO, SiteSettingsDTO } from '@repo/types'
import { pagePath } from '@repo/types/page'
import type { Metadata } from 'next'
import { getPage, getSiteSettings } from './api'

export function contentMetadata(
  settings: SiteSettingsDTO,
  path: string,
  content: {
    title: string
    seo?: SEODTO
    excerpt?: string | null
    cover?: MediaDTO | null
    publishedAt?: string | null
  },
): Metadata {
  const { siteName } = settings
  const base = content.title.trim() || siteName || 'next-payload'
  const title =
    content.seo?.title?.trim() || (siteName && siteName !== base ? `${base} | ${siteName}` : base)
  const description =
    content.seo?.description || content.excerpt || settings.description || undefined
  const image = content.seo?.image || content.cover || settings.shareImage
  const canonical = process.env.SITE_URL ? new URL(path, process.env.SITE_URL) : undefined
  return {
    title,
    description,
    robots: content.seo?.noIndex ? { index: false, follow: true } : undefined,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      ...('publishedAt' in content
        ? { type: 'article' as const, publishedTime: content.publishedAt || undefined }
        : { type: 'website' as const }),
      title,
      description,
      url: canonical,
      siteName: siteName || undefined,
      images: image ? [{ url: image.url, alt: image.alt }] : undefined,
    },
  }
}

export async function pageMetadata(slug: string): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPage(slug), getSiteSettings()])
  if (!page) return { title: settings.siteName || 'next-payload', robots: { index: false } }
  return contentMetadata(settings, pagePath(slug), page)
}
