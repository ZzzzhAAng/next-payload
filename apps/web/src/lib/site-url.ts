import type { Locale } from '@repo/types'

import { localePath } from './i18n'

/** Public origin shared by metadata, crawler rules and localized links. */
export const siteURL = (): string =>
  (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001').replace(/\/+$/, '')

export const absoluteURL = (path: string): string =>
  new URL(path, `${siteURL()}/`).toString()

export const canonicalURL = (locale: Locale, path: string): string =>
  absoluteURL(localePath(locale, path))
