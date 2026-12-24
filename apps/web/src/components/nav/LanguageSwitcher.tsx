'use client'

import type { Locale } from '@repo/types'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { localeLabels, localePath, locales, splitLocalePath } from '@/lib/i18n'

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname()
  const { path } = splitLocalePath(pathname ?? '/')

  return (
    <div className="flex items-center gap-1 text-sm">
      {locales.map((item) => {
        const active = item === locale

        return (
          <Link
            key={item}
            href={localePath(item, path)}
            aria-current={active ? 'true' : undefined}
            className={
              active
                ? 'rounded-full bg-accent/10 px-3 py-1 font-medium text-accent'
                : 'rounded-full px-3 py-1 text-soft hover:text-heading'
            }
          >
            {localeLabels[item]}
          </Link>
        )
      })}
    </div>
  )
}
