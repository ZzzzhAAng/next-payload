import type { MetadataRoute } from 'next'
import type { Locale } from '@repo/types'

import { getSitemapData } from '@/lib/api'
import { locales, localePath } from '@/lib/i18n'
import { absoluteURL } from '@/lib/seo'

const HREFLANG: Record<Locale, string> = { zh: 'zh-CN', en: 'en' }

/**
 * Dynamic sitemap: every published Page and Post, once per locale, with
 * hreflang alternates. URLs flagged `noindex` for a locale are left out for
 * that locale.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getSitemapData()

  const paths: { path: string; lastModified: string; noindex: Record<Locale, boolean> }[] = []

  for (const page of data.pages) {
    paths.push({
      path: page.slug === 'home' ? '/' : `/${page.slug}`,
      lastModified: page.updatedAt,
      noindex: page.noindex,
    })
  }

  for (const post of data.posts) {
    if (!post.category) {
      continue
    }

    paths.push({
      path: `/${post.category}/${post.slug}`,
      lastModified: post.updatedAt,
      noindex: post.noindex,
    })
  }

  const entries: MetadataRoute.Sitemap = []

  for (const { path, lastModified, noindex } of paths) {
    const included = locales.filter((locale) => !noindex[locale])

    if (included.length === 0) {
      continue
    }

    const languages: Record<string, string> = {}

    for (const locale of included) {
      languages[HREFLANG[locale]] = absoluteURL(localePath(locale, path))
    }

    languages['x-default'] = absoluteURL(
      localePath(included.includes('zh') ? 'zh' : included[0], path),
    )

    for (const locale of included) {
      entries.push({
        url: absoluteURL(localePath(locale, path)),
        lastModified,
        alternates: { languages },
      })
    }
  }

  return entries
}
