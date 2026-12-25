const DEFAULT_WEB_URL = 'http://localhost:3001'

/**
 * Base URL of the web app (no trailing slash). Shared by admin preview links
 * and the revalidation webhook so the default lives in one place.
 */
export const getWebURL = (): string =>
  (process.env.WEB_URL ?? DEFAULT_WEB_URL).replace(/\/+$/, '')

/**
 * Whether WEB_URL is configured. Revalidation stays optional: without it the
 * webhook is skipped instead of falling back to localhost.
 */
export const hasWebURL = (): boolean => Boolean(process.env.WEB_URL)
