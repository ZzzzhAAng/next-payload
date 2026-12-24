import type { Locale } from '@repo/types'

/** Site languages. `zh` is the default and source language. */
export const locales: readonly Locale[] = ['zh', 'en']

export const defaultLocale: Locale = 'zh'

export const isLocale = (value: string): value is Locale =>
  locales.includes(value as Locale)
