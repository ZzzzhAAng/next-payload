import type { Locale } from '@repo/types'

/** Site languages. `zh` is the default and source language. */
export const locales: readonly Locale[] = ['zh', 'en']

export const defaultLocale: Locale = 'zh'

/** Label shown in the language switcher. */
export const localeLabels: Record<Locale, string> = {
  zh: '中文',
  en: 'EN',
}

/** Value used for `<html lang>` and hreflang alternates. */
export const hreflang: Record<Locale, string> = {
  zh: 'zh-CN',
  en: 'en',
}

export const isLocale = (value: string): value is Locale =>
  locales.includes(value as Locale)

export const otherLocale = (locale: Locale): Locale => (locale === 'zh' ? 'en' : 'zh')

/**
 * Prefix a site-relative path with the locale segment (`/news` → `/zh/news`).
 * External URLs, hash links and already-prefixed paths are returned unchanged.
 */
export const localePath = (locale: Locale, path: string): string => {
  // Leave external, protocol-relative, hash and scheme links (mailto:, tel:) untouched.
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//') || path.startsWith('#')) {
    return path
  }

  const normalized = path.startsWith('/') ? path : `/${path}`
  const firstSegment = normalized.split('/')[1] ?? ''

  if (isLocale(firstSegment)) {
    return normalized
  }

  return normalized === '/' ? `/${locale}` : `/${locale}${normalized}`
}

/** Split `/zh/news` into its locale and locale-free path. */
export const splitLocalePath = (pathname: string): { locale: Locale | null; path: string } => {
  const segments = pathname.split('/')
  const maybeLocale = segments[1] ?? ''

  if (!isLocale(maybeLocale)) {
    return { locale: null, path: pathname }
  }

  const rest = segments.slice(2).join('/')

  return { locale: maybeLocale, path: rest ? `/${rest}` : '/' }
}
