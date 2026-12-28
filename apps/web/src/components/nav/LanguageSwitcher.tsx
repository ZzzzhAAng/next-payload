'use client'

import type { Locale } from '@repo/types'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

import { hreflang, localeLabels, locales, splitLocalePath } from '@/lib/i18n'

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname()
  const { path } = splitLocalePath(pathname ?? '/')
  const query = useSearchParams().toString()
  const rest = (path === '/' ? '' : path) + (query ? `?${query}` : '')

  return (
    <div className="flex items-center text-[15px] font-medium">
      <svg
        className="mr-1.5"
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4" ry="10" />
        <path d="M2 12h20" />
      </svg>
      {locales.map((item) => {
        const active = item === locale

        return (
          <Link
            key={item}
            hrefLang={hreflang[item]}
            href={`/${item}${rest}`}
            aria-current={active ? 'true' : undefined}
            className="hover:text-accent-strong"
          >
            {localeLabels[item]}
            {item !== locales.at(-1) && <span aria-hidden="true">/</span>}
          </Link>
        )
      })}
    </div>
  )
}
