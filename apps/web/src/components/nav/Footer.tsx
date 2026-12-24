import type { Locale, NavigationDTO, SiteSettingsDTO } from '@repo/types'
import Link from 'next/link'

import { localePath } from '@/lib/i18n'

export function Footer({
  locale,
  settings,
  navigation,
}: {
  locale: Locale
  settings: SiteSettingsDTO
  navigation: NavigationDTO
}) {
  const social = [
    { label: 'LinkedIn', href: settings.socialLinks.linkedin },
    { label: 'Twitter', href: settings.socialLinks.twitter },
    { label: 'GitHub', href: settings.socialLinks.github },
    { label: 'Hugging Face', href: settings.socialLinks.huggingface },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href))

  // No `new Date()` here: the footer is part of the prerendered shell.
  const copyright = settings.footerCopyright[locale] ?? `© ${settings.siteName[locale]}`

  return (
    <footer className="border-t border-border bg-surface text-sm text-soft">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-5">
        <div>
          <div className="font-heading text-lg font-bold text-heading">
            {settings.siteName[locale]}
          </div>
          {settings.siteDescription[locale] ? (
            <p className="mt-3 leading-6">{settings.siteDescription[locale]}</p>
          ) : null}
          {social.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-4">
              {social.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-heading"
                >
                  {item.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        {navigation.items.map((item) => (
          <div key={item.id ?? item.href}>
            <h2 className="font-semibold text-heading">{item.label[locale]}</h2>
            <ul className="mt-3 space-y-2">
              {item.children.map((child) => (
                <li key={child.id ?? child.href}>
                  <Link href={localePath(locale, child.href)} className="hover:text-heading">
                    {child.label[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h2 className="font-semibold text-heading">
            {locale === 'zh' ? '联系我们' : 'Contact'}
          </h2>
          <ul className="mt-3 space-y-2">
            {settings.email ? (
              <li>
                <a href={`mailto:${settings.email}`} className="hover:text-heading">
                  {settings.email}
                </a>
              </li>
            ) : null}
            {settings.phone ? <li>{settings.phone}</li> : null}
          </ul>
        </div>
      </div>

      <div className="mx-auto max-w-6xl border-t border-border px-6 py-6 text-xs">
        {copyright}
      </div>
    </footer>
  )
}
