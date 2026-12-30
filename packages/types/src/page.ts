export type Language = 'zh' | 'en'
export const isLanguage = (value: unknown): value is Language => value === 'zh' || value === 'en'
export const languageTag = (lang: Language) => (lang === 'zh' ? 'zh-CN' : 'en')

export const HOME_SLUG = 'home'

const reserved = new Set([
  'api',
  'posts',
  'preview',
  '_next',
  '_not-found',
  '_global-error',
  'favicon.ico',
])

export function isPageSlug(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 200) return false
  const lower = value.toLowerCase()
  return (
    !reserved.has(lower) &&
    (lower !== HOME_SLUG || value === HOME_SLUG) &&
    /^[\p{L}\p{N}_-][\p{L}\p{M}\p{N}_. -]*$/u.test(value) &&
    !value.endsWith(' ')
  )
}

const pageRootReserved = new Set(['zh', 'en', 'robots.txt', 'sitemap.xml', 'llms.txt'])

/** Store a decoded path without the locale. Encode each segment only at the HTTP boundary. */
export function isPagePath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 200) return false
  const parts = value.split('/')
  const first = parts[0].toLowerCase()
  return (
    !pageRootReserved.has(first) &&
    (first !== HOME_SLUG || parts.length === 1) &&
    parts.every(isPageSlug)
  )
}

export function localizedPath(path: string, lang?: Language) {
  if (
    !lang ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    /^\/(?:api|_next|zh|en)(?:[/?#]|$)|^\/(?:favicon\.ico|sitemap\.xml|robots\.txt|llms\.txt)(?:[?#]|$)/i.test(
      path,
    )
  )
    return path
  return `/${lang}${path.replace(/^\/(?:home)?(?=[?#]|$)/, '')}`
}

export const pagePath = (slug: string, lang?: Language) =>
  localizedPath(
    slug === HOME_SLUG ? '/' : `/${slug.split('/').map(encodeURIComponent).join('/')}`,
    lang,
  )

// Preserve the webhook format for independently deployed CMS and Web versions.
export const pageTag = (slugOrId: string | number) => `page:${slugOrId}`

export const postsPath = (category?: string, lang?: Language) =>
  localizedPath(category ? `/posts/${encodeURIComponent(category)}` : '/posts', lang)

export const postPath = (category: string, slug: string, lang?: Language) =>
  `${postsPath(category, lang)}/${encodeURIComponent(slug)}`

export const postsPerPage = 9

export function positiveInteger(value: unknown, max = 2_147_483_647): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  return Number(value) <= max ? Number(value) : null
}

/** Editor-provided links may be site paths or explicit HTTP(S) URLs. */
export function isSiteLink(value: unknown): value is string {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return false
  if (value.startsWith('/')) return !value.startsWith('//')
  return /^https?:\/\//i.test(value) && URL.canParse(value)
}
