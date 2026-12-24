import type { Locale, PostDTO, SiteSettingsDTO } from '@repo/types'

import { canonicalURL, siteURL } from './seo'

/** JSON-LD objects handed to the `JsonLd` component. */
export type JsonLdObject = Record<string, unknown>

const SCHEMA_CONTEXT = 'https://schema.org'

const inLanguage = (locale: Locale): string => (locale === 'zh' ? 'zh-CN' : 'en')

export const organizationJsonLd = (
  settings: SiteSettingsDTO,
  locale: Locale,
): JsonLdObject => ({
  '@context': SCHEMA_CONTEXT,
  '@type': 'Organization',
  name: settings.siteName[locale],
  url: siteURL(),
  description: settings.siteDescription[locale] ?? undefined,
  logo: settings.logoUrl ?? undefined,
  email: settings.email ?? undefined,
  telephone: settings.phone ?? undefined,
  sameAs: [
    settings.socialLinks.twitter,
    settings.socialLinks.linkedin,
    settings.socialLinks.github,
    settings.socialLinks.huggingface,
  ].filter((value): value is string => Boolean(value)),
})

export const webSiteJsonLd = (
  settings: SiteSettingsDTO,
  locale: Locale,
): JsonLdObject => ({
  '@context': SCHEMA_CONTEXT,
  '@type': 'WebSite',
  name: settings.siteName[locale],
  url: siteURL(),
  description: settings.siteDescription[locale] ?? undefined,
  inLanguage: inLanguage(locale),
})

export type BreadcrumbItem = {
  name: string
  url: string
}

export const breadcrumbJsonLd = (items: BreadcrumbItem[]): JsonLdObject => ({
  '@context': SCHEMA_CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
})

export const newsArticleJsonLd = (
  post: PostDTO,
  locale: Locale,
  settings: SiteSettingsDTO,
): JsonLdObject => ({
  '@context': SCHEMA_CONTEXT,
  '@type': 'NewsArticle',
  headline: post.title[locale],
  description: post.excerpt[locale] ?? post.seo[locale].description ?? undefined,
  image: post.coverImage ? [post.coverImage.url] : undefined,
  datePublished: post.publishedAt ?? undefined,
  dateModified: post.updatedAt,
  inLanguage: inLanguage(locale),
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': canonicalURL(locale, `/${post.category?.slug ?? 'news'}/${post.slug}`),
  },
  publisher: {
    '@type': 'Organization',
    name: settings.siteName[locale],
    url: siteURL(),
  },
})
