import type { CategoryDTO, LocalizedContent, MediaDTO, SEODTO, SiteSettingsDTO } from '@repo/types'
import { languageTag, localizedPath, type Language } from '@repo/types/page'
import type { Metadata } from 'next'

export type Content = Partial<LocalizedContent> & {
  title: string
  seo?: SEODTO
  excerpt?: string | null
  cover?: MediaDTO | null
  publishedAt?: string | null
  category?: CategoryDTO | null
}

export function siteOrigin() {
  const url = process.env.SITE_URL
  if (!url || !URL.canParse(url)) return undefined
  const origin = new URL(url)
  if (!['https:', 'http:'].includes(origin.protocol)) return undefined
  return origin.origin
}

export function alternateLinks(origin: string, path: string, languages: Language[]) {
  const links: Record<string, string> = {}
  for (const language of languages)
    links[languageTag(language)] = origin + localizedPath(path, language)
  if (languages.includes('zh')) links['x-default'] = links['zh-CN']
  return links
}

export function presentation(settings: SiteSettingsDTO, content: Content) {
  const { siteName } = settings
  const base = content.title.trim() || siteName || 'next-payload'
  const title =
    content.seo?.title?.trim() || (siteName && siteName !== base ? `${base} | ${siteName}` : base)
  const description =
    content.seo?.description || content.excerpt || settings.description || undefined
  const image = content.seo?.image || content.cover || settings.shareImage
  return { title, description, image }
}

export function contentMetadata(
  settings: SiteSettingsDTO,
  lang: Language,
  path: string,
  content: Content,
): Metadata {
  const { title, description, image } = presentation(settings, content)
  const origin = siteOrigin()
  const language = content.contentLanguage ?? lang
  const canonical = origin ? origin + localizedPath(path, language) : undefined
  const languages = content.indexableLanguages ?? ['zh', 'en']
  const indexable = languages.includes(lang) && !content.seo?.noIndex && language === lang
  const locale = (value: Language) => (value === 'zh' ? 'zh_CN' : 'en_US')
  return {
    title,
    description,
    robots: indexable ? undefined : { index: false, follow: true },
    alternates: origin
      ? { canonical, languages: indexable ? alternateLinks(origin, path, languages) : undefined }
      : undefined,
    openGraph: {
      ...('publishedAt' in content
        ? { type: 'article' as const, publishedTime: content.publishedAt || undefined }
        : { type: 'website' as const }),
      title,
      description,
      url: canonical,
      locale: locale(language),
      alternateLocale: indexable
        ? languages.filter((item) => item !== lang).map(locale)
        : undefined,
      siteName: settings.siteName || undefined,
      images: image ? [{ url: image.url, alt: image.alt }] : undefined,
    },
  }
}
