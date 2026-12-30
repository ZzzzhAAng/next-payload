import type { Language } from '@repo/types/page'
import { LanguageSwitch } from './LanguageSwitch'
import type { LinkDTO, SiteSettingsDTO } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

function NavLinks({ items }: { items: LinkDTO[] }) {
  return items.map(
    ({ label, href }, index) =>
      href && (
        <a className="block py-2 hover:underline hover:underline-offset-4" href={href} key={index}>
          {label}
        </a>
      ),
  )
}

export function SiteHeader({ settings, lang }: { settings: SiteSettingsDTO; lang: Language }) {
  const { logo, navigation } = settings
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="site-width flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
        <Link
          href={`/${lang}`}
          className="flex min-w-0 items-center gap-3 text-lg font-semibold tracking-tight"
        >
          {logo && (
            <Image
              src={logo.url}
              alt={logo.alt}
              width={logo.width ?? 96}
              height={logo.height ?? 96}
              className="h-10 w-auto max-w-36 object-contain"
            />
          )}
          {settings.siteName ?? 'next-payload'}
        </Link>
        {navigation?.length ? (
          <nav
            aria-label={lang === 'en' ? 'Main navigation' : '主导航'}
            className="relative flex w-full flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium sm:w-auto"
          >
            {navigation.map((item, index) => (
              <div key={index} className="flex items-center gap-1 sm:relative">
                <a href={item.href} className="py-2 hover:text-teal-800">
                  {item.label}
                </a>
                {item.children.length > 0 && (
                  <details className="group" name="submenu">
                    <summary
                      aria-label={`${item.label} ${lang === 'en' ? 'submenu' : '子菜单'}`}
                      className="cursor-pointer list-none rounded p-2 hover:bg-zinc-100"
                    >
                      <svg
                        aria-hidden="true"
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        className="group-open:rotate-180"
                      >
                        <path
                          d="m3 6 5 5 5-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </summary>
                    <div className="absolute inset-x-0 z-10 mt-3 rounded-lg border border-zinc-200 bg-white px-4 py-2 shadow-lg sm:left-auto sm:w-48">
                      <NavLinks items={item.children} />
                    </div>
                  </details>
                )}
              </div>
            ))}
          </nav>
        ) : null}
        <LanguageSwitch lang={lang} />
      </div>
    </header>
  )
}

export function SiteFooter({ settings, lang }: { settings: SiteSettingsDTO; lang: Language }) {
  const {
    copyright,
    description,
    address,
    email,
    phone,
    footerLinks = [],
    socialLinks = [],
  } = settings
  if (
    !copyright &&
    !description &&
    !address &&
    !email &&
    !phone &&
    !footerLinks.length &&
    !socialLinks.length
  )
    return null
  return (
    <footer className="border-t border-zinc-200 bg-white text-sm text-zinc-600">
      <div className="site-width py-10">
        <div className="flex flex-wrap justify-between gap-x-12 gap-y-6">
          <div className="max-w-sm">
            <div className="text-base font-semibold text-zinc-900">{settings.siteName}</div>
            {description && <p className="mt-3 leading-6">{description}</p>}
          </div>
          {footerLinks.length > 0 && (
            <nav aria-label={lang === 'en' ? 'Footer' : '页脚链接'}>
              <NavLinks items={footerLinks} />
            </nav>
          )}
          <address className="grid content-start gap-2 py-2 not-italic">
            {email && <a href={`mailto:${email}`}>{email}</a>}
            {phone && <a href={`tel:${phone}`}>{phone}</a>}
            {address && <span>{address}</span>}
          </address>
        </div>
        {(copyright || socialLinks.length > 0) && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-5">
            <small className="text-sm">{copyright}</small>
            {socialLinks.length > 0 && (
              <nav
                aria-label={lang === 'en' ? 'Social links' : '社交媒体'}
                className="flex flex-wrap gap-5"
              >
                <NavLinks items={socialLinks} />
              </nav>
            )}
          </div>
        )}
      </div>
    </footer>
  )
}
