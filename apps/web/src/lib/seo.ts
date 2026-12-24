import type { Locale, MediaDTO, SeoDTO, SiteSettingsDTO } from '@repo/types'
import type { Metadata } from 'next'

import { localePath } from './i18n'

const DEFAULT_SITE_URL = 'http://localhost:3001'

/** Public origin used for canonical URLs, Open Graph and the sitemap. */
export const siteURL = (): string =>
  (process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, '')

export const absoluteURL = (path: string): string =>
  new URL(path, `${siteURL()}/`).toString()

export const canonicalURL = (locale: Locale, path: string): string =>
  absoluteURL(localePath(locale, path))

/** hreflang map: zh-CN, en and x-default (the Chinese URL). */
export const localizedAlternates = (path: string): Record<string, string> => ({
  'zh-CN': absoluteURL(localePath('zh', path)),
  en: absoluteURL(localePath('en', path)),
  'x-default': absoluteURL(localePath('zh', path)),
})

export const OPEN_GRAPH_LOCALES: Record<Locale, string> = {
  zh: 'zh_CN',
  en: 'en_US',
}

export type MetadataInput = {
  locale: Locale
  /** Locale-free path, e.g. `/news/foo` or `/`. */
  path: string
  /** Content title: used for `<title>` (via the layout template) when no SEO title is set. */
  title: string | null
  /** Fallback description (e.g. a category description) when SEO has none. */
  description?: string | null
  seo?: SeoDTO | null
  settings: SiteSettingsDTO
  /** Fallback Open Graph image (e.g. the post cover). */
  image?: MediaDTO | null
  article?: {
    publishedTime?: string | null
    modifiedTime?: string | null
  }
}

/**
 * Shared metadata builder. Precedence (PLAN.md §7.1):
 * seo.title → content title (+ layout template) ; seo.description → explicit
 * description → site description ; seo.ogImage → image ; canonical → page URL.
 */
export const buildMetadata = ({
  locale,
  path,
  title,
  description,
  seo,
  settings,
  image,
  article,
}: MetadataInput): Metadata => {
  const siteName = settings.siteName[locale] || 'SpatialVerse'
  const metaTitle = seo?.title ?? title ?? null
  const metaDescription =
    seo?.description ?? description ?? settings.siteDescription[locale] ?? undefined
  const ogImage = seo?.ogImage ?? image ?? null
  const url = canonicalURL(locale, path)

  const images = ogImage
    ? [
        {
          url: ogImage.url,
          alt: ogImage.alt,
          ...(ogImage.width ? { width: ogImage.width } : {}),
          ...(ogImage.height ? { height: ogImage.height } : {}),
        },
      ]
    : undefined

  const openGraph = {
    title: metaTitle ?? siteName,
    description: metaDescription,
    url,
    siteName,
    locale: OPEN_GRAPH_LOCALES[locale],
    images,
    ...(article
      ? {
          type: 'article' as const,
          publishedTime: article.publishedTime ?? undefined,
          modifiedTime: article.modifiedTime ?? undefined,
        }
      : { type: 'website' as const }),
  }

  return {
    title: seo?.title ? { absolute: seo.title } : (title ?? undefined),
    description: metaDescription,
    alternates: {
      canonical: seo?.canonical ?? url,
      languages: localizedAlternates(path),
    },
    openGraph,
    twitter: {
      card: 'summary_large_image',
      title: metaTitle ?? siteName,
      description: metaDescription,
      images: images?.map((item) => item.url),
    },
    robots: seo?.noindex ? { index: false, follow: false } : { index: true, follow: true },
  }
}
