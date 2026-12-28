import type { MetadataRoute } from 'next'
import type { Locale } from '@repo/types'

import { getSitemapData } from '@/lib/api'
import { hreflang, locales } from '@/lib/i18n'
import { localizedAlternates } from '@/lib/seo/metadata'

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

    const languages = localizedAlternates(path, included)

    for (const locale of included) {
      entries.push({
        url: languages[hreflang[locale]],
        lastModified,
        alternates: { languages },
      })
    }
  }

  return entries
}
