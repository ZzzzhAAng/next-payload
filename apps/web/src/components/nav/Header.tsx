import type { Locale, MenuItemDTO, NavigationDTO, SiteSettingsDTO } from '@repo/types'
import Link from 'next/link'
import { Suspense } from 'react'

import { ContactDialog } from '@/components/contact/ContactDialog'
import { localePath, localeLabels } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import { LanguageSwitcher } from './LanguageSwitcher'
import { MobileMenu } from './MobileMenu'
import { primaryNavigation } from './primaryNavigation'

type NavItemProps = { item: MenuItemDTO; locale: Locale }

function NavLink({ item, locale, className }: NavItemProps & { className: string }) {
  return item.external ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={className}>
      {item.label[locale]}
    </a>
  ) : (
    <Link href={localePath(locale, item.href)} className={className}>
      {item.label[locale]}
    </Link>
  )
}

function SubmenuLinks({ item, locale }: NavItemProps) {
  return item.children.map((child) => (
    <li key={child.id ?? child.href}>
      <NavLink
        item={child}
        locale={locale}
        className="block rounded-lg px-3 py-3 hover:bg-accent/5 lg:py-2 lg:text-sm"
      />
    </li>
  ))
}

function MobileNavItem({ item, locale }: NavItemProps) {
  const linkClass = 'block py-4 pl-2 text-lg font-medium'
  if (!item.children.length) {
    return <NavLink item={item} locale={locale} className={linkClass} />
  }

  return (
    <div className="relative">
      <NavLink item={item} locale={locale} className={`${linkClass} mr-12`} />
      <details className="group/submenu">
        <summary
          aria-label={locale === 'zh' ? `${item.label.zh}子菜单` : `${item.label.en} submenu`}
          className="absolute top-2 right-0 flex size-11 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-accent/5 focus-visible:outline-accent-strong [&::-webkit-details-marker]:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 group-open/submenu:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path d="m5 8 5 5 5-5" />
          </svg>
        </summary>
        <ul className="mb-2 ml-2 border-l border-border pl-3">
          <SubmenuLinks item={item} locale={locale} />
        </ul>
      </details>
    </div>
  )
}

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
  const items = primaryNavigation(navigation)
  const actions = (
    <>
      <Suspense fallback={<span className="text-sm text-soft">{localeLabels[locale]}</span>}>
        <LanguageSwitcher locale={locale} />
      </Suspense>
      {settings.email && (
        <ContactDialog
          label={ui.contact}
          heading={ui.contact}
          locale={locale}
          email={settings.email}
          phone={settings.phone}
          className="rounded-pill bg-linear-135 from-[#6e5bff] to-[#5d8aff] px-6 py-[11px] text-center text-sm font-medium text-white shadow-card hover:brightness-105"
        />
      )}
    </>
  )

  return (
    <header className="sticky top-0 z-40 flex h-(--header-height) shrink-0 items-center border-b border-border bg-white/95 px-[6%] backdrop-blur">
      <Link href={localePath(locale, '/')} className="shrink-0 pl-2 font-heading text-xl font-bold">
        {settings.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- the logo URL is CMS-managed and may be any CDN host
          <img src={settings.logoUrl} alt={settings.siteName[locale]} className="h-8 w-auto" />
        ) : (
          settings.siteName[locale] || 'SpatialVerse'
        )}
      </Link>
      <nav aria-label="Primary" className="ml-6 hidden items-center gap-2 lg:flex xl:gap-8">
        {items.map((item) => (
          <div key={item.id ?? item.href} className="group relative">
            <NavLink
              item={item}
              locale={locale}
              className="px-2 py-2 text-[15px] font-medium hover:text-accent-strong"
            />
            {item.children.length > 0 && (
              <div className="invisible absolute top-full left-0 pt-3 group-focus-within:visible group-hover:visible">
                <ul className="min-w-44 rounded-card border border-border bg-surface p-2 shadow-card">
                  <SubmenuLinks item={item} locale={locale} />
                </ul>
              </div>
            )}
          </div>
        ))}
      </nav>
      <div className="ml-auto hidden shrink-0 items-center gap-6 whitespace-nowrap lg:flex xl:gap-10">
        {actions}
      </div>
      <MobileMenu label={ui.menu}>
        <nav aria-label={ui.menu} className="grid gap-1 px-[6%] pt-5 pb-4">
          {items.map((item) => (
            <MobileNavItem key={item.id ?? item.href} item={item} locale={locale} />
          ))}
        </nav>
        <div className="grid gap-6 border-t border-border px-[6%] py-7">{actions}</div>
      </MobileMenu>
    </header>
  )
}
