import type { Locale, SiteSettingsDTO } from '@repo/types'

export function Footer({
  locale,
  settings,
}: {
  locale: Locale
  settings: SiteSettingsDTO
}) {
  const social = [
    { label: 'LinkedIn', href: settings.socialLinks.linkedin },
    { label: 'Twitter', href: settings.socialLinks.twitter },
    { label: 'GitHub', href: settings.socialLinks.github },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href))

  // No `new Date()` here: the footer is part of the prerendered shell.
  const copyright = settings.footerCopyright[locale] ?? `© ${settings.siteName[locale]}`

  return (
    <footer className="border-t border-border bg-surface text-sm text-soft">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="font-heading text-lg font-bold text-heading">
            {settings.siteName[locale]}
          </div>
          {settings.siteDescription[locale] ? (
            <p className="mt-3 max-w-md leading-6">{settings.siteDescription[locale]}</p>
          ) : null}
          {social.length > 0 ? (
            <div className="mt-4 flex gap-4">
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

        <div>
          <h2 className="font-semibold text-heading">
            {locale === 'zh' ? '联系我们' : 'Contact'}
          </h2>
          <ul className="mt-3 space-y-1">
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
