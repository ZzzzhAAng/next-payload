import type { Locale, MenuItemDTO, NavigationDTO, SiteSettingsDTO } from '@repo/types'
import Link from 'next/link'
import { Suspense } from 'react'

import { localePath, localeLabels } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import { LanguageSwitcher } from './LanguageSwitcher'

function NavLink({
  item,
  locale,
  className,
}: {
  item: MenuItemDTO
  locale: Locale
  className?: string
}) {
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noreferrer" className={className}>
        {item.label[locale]}
      </a>
    )
  }

  return (
    <Link href={localePath(locale, item.href)} className={className}>
      {item.label[locale]}
    </Link>
  )
}

const linkClass = 'text-sm font-medium text-muted transition-colors hover:text-heading'

export function Header({
  locale,
  navigation,
  settings,
}: {
  locale: Locale
  navigation: NavigationDTO
  settings: SiteSettingsDTO
}) {
  const ui = uiStrings(locale)

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:gap-6 sm:px-6">
        <Link
          href={localePath(locale, '/')}
          className="flex min-w-0 items-center gap-2 truncate font-heading text-xl font-bold text-heading"
        >
          {settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- the logo URL is CMS-managed and may be any CDN host
            <img
              src={settings.logoUrl}
              alt={settings.siteName[locale]}
              className="h-auto max-h-8 w-auto min-w-0 object-contain"
            />
          ) : (
            <span>{settings.siteName[locale] || 'SpatialVerse'}</span>
          )}
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {navigation.items.map((item) => (
            <div key={item.id ?? item.href} className="group relative">
              <NavLink item={item} locale={locale} className={linkClass} />
              {item.children.length > 0 ? (
                <div className="invisible absolute left-0 top-full z-50 pt-3 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100">
                  <ul className="min-w-52 rounded-card border border-border bg-surface p-2 shadow-card">
                    {item.children.map((child) => (
                      <li key={child.id ?? child.href}>
                        <NavLink
                          item={child}
                          locale={locale}
                          className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-accent/5 hover:text-heading"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <Suspense
            fallback={<span className="text-sm text-soft">{localeLabels[locale]}</span>}
          >
            <LanguageSwitcher locale={locale} />
          </Suspense>

          {settings.email ? (
            <a
              href={`mailto:${settings.email}`}
              className="hidden rounded-pill bg-gradient-to-r from-[#6e5bff] to-[#5d8aff] px-6 py-2.5 text-sm font-medium text-white sm:inline-block"
            >
              {ui.contact}
            </a>
          ) : null}

          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded-full border border-border px-4 py-1.5 text-sm text-muted">
              {ui.menu}
            </summary>
            <nav className="absolute right-0 top-full z-50 mt-2 w-64 rounded-card border border-border bg-surface p-3 shadow-card">
              <ul className="space-y-1">
                {navigation.items.map((item) => (
                  <li key={item.id ?? item.href}>
                    <NavLink
                      item={item}
                      locale={locale}
                      className="block rounded-lg px-3 py-2 text-sm text-heading hover:bg-accent/5"
                    />
                    {item.children.length > 0 ? (
                      <ul className="ml-3 border-l border-border pl-3">
                        {item.children.map((child) => (
                          <li key={child.id ?? child.href}>
                            <NavLink
                              item={child}
                              locale={locale}
                              className="block rounded-lg px-2 py-1.5 text-sm text-muted hover:bg-accent/5"
                            />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  )
}
