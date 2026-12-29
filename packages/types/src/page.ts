/** The CMS stores one decoded path segment. Only the HTTP boundary encodes it. */
export const HOME_SLUG = 'home'

const reserved = new Set(['api', 'preview', '_next', '_not-found', '_global-error', 'favicon.ico'])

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
export const pagePath = (slug: string) => (slug === HOME_SLUG ? '/' : `/${encodeURIComponent(slug)}`)

// Preserve the webhook format for independently deployed CMS and Web versions.
export const pageTag = (slugOrId: string | number) => `page:${slugOrId}`
