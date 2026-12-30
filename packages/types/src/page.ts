/** The CMS stores one decoded path segment. Only the HTTP boundary encodes it. */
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

/** Public path for a validated, decoded CMS slug. */
export const pagePath = (slug: string) =>
  slug === HOME_SLUG ? '/' : `/${encodeURIComponent(slug)}`

// Preserve the webhook format for independently deployed CMS and Web versions.
export const pageTag = (slugOrId: string | number) => `page:${slugOrId}`

export const postsPath = (category?: string) =>
  category ? `/posts/${encodeURIComponent(category)}` : '/posts'

export const postPath = (category: string, slug: string) =>
  `${postsPath(category)}/${encodeURIComponent(slug)}`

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
