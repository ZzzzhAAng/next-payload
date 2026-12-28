import type { Locale, NavigationDTO, SiteSettingsDTO } from '@repo/types'
import Link from 'next/link'

import { ContactDialog } from '@/components/contact/ContactDialog'
import { getPage } from '@/lib/api'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import { aboutPath, primaryNavigation, solutionHref, solutionsPath } from './primaryNavigation'

export async function Footer({
  locale,
  settings,
  navigation,
}: {
  locale: Locale
  settings: SiteSettingsDTO
  navigation: NavigationDTO
}) {
  const items = primaryNavigation(navigation)
  const hasSolutions = items.some((item) => item.href === solutionsPath)
  const page = hasSolutions ? await getPage(solutionsPath.slice(1)) : null
  const solutions = page?.content[locale].find((block) => block.blockType === 'cardGrid')
  const about = items.find((item) => item.href === aboutPath)
  const social = [
    { label: 'LinkedIn', href: settings.socialLinks.linkedin },
    { label: 'Twitter', href: settings.socialLinks.twitter },
    { label: 'GitHub', href: settings.socialLinks.github },
    { label: 'Hugging Face', href: settings.socialLinks.huggingface },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href))
  const zh = locale === 'zh'
  const contact = uiStrings(locale).contact
  const copyright = settings.footerCopyright[locale] ?? `© ${settings.siteName[locale]}`
  const [owner, registration] = copyright.split(/ · (?=.+ICP备)/)
  const heading = 'mb-3.5 text-xs leading-[17px] font-medium text-muted'
  const column = 'flex flex-col gap-2.5'

  return (
    <footer className="border-t border-border bg-surface px-[6%] pt-14 pb-8 text-[13.5px] leading-[19px] text-[#364150] [&_a:hover]:text-accent-strong">
      <div className="grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-[2fr_repeat(4,minmax(0,1fr))]">
        <div>
          <div className="mb-3.5 text-base leading-[21px] font-bold text-foreground">
            {settings.siteName[locale]}
          </div>
          {hasSolutions ? (
            <a href="https://www.manycoretech.com/" target="_blank" rel="noreferrer">
              {zh ? '群核科技旗下品牌' : 'A Manycore brand'}
            </a>
          ) : (
            settings.siteDescription[locale]
          )}
        </div>
        {items
          .filter((item) => item !== about)
          .map((item) => (
            <div key={item.id ?? item.href}>
              <h2 className={heading}>{item.label[locale]}</h2>
              <div className={column}>
                {item.href === solutionsPath && solutions?.cards.length ? (
                  <>
                    {solutions.cards.slice(0, 3).map((card, index) => (
                      <Link
                        key={index}
                        href={localePath(locale, solutionHref(card.href || item.href, index))}
                      >
                        {card.title}
                      </Link>
                    ))}
                    <Link
                      href={localePath(locale, item.href)}
                      className="border-t border-border pt-2 text-[11px]"
                    >
                      {zh ? '查看全部解决方案' : 'View all solutions'} →
                    </Link>
                  </>
                ) : (
                  <Link href={localePath(locale, item.href)}>{item.label[locale]}</Link>
                )}
                {item.children.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-xs">{zh ? '更多' : 'More'}</summary>
                    <div className={`${column} mt-2`}>
                      {item.children.map((child) => (
                        <Link key={child.id ?? child.href} href={localePath(locale, child.href)}>
                          {child.label[locale]}
                        </Link>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </div>
          ))}
        <div>
          <h2 className={heading}>{zh ? '公司' : 'Company'}</h2>
          <div className={column}>
            {about && <Link href={localePath(locale, about.href)}>{about.label[locale]}</Link>}
            {settings.email && (
              <ContactDialog
                label={contact}
                heading={contact}
                locale={locale}
                email={settings.email}
                phone={settings.phone}
                className="w-fit"
              />
            )}
            {social.length > 0 && (
              <div className="my-1.5 flex flex-wrap items-center gap-2.5">
                {social.map(({ label, href }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    target="_blank"
                    rel="noreferrer"
                    className="flex size-10 items-center justify-center text-xs font-bold"
                  >
                    {label === 'LinkedIn' ? (
                      <span className="rounded-xs bg-[#465562] px-0.5 text-xl leading-[21px] text-white">
                        in
                      </span>
                    ) : label === 'Hugging Face' ? (
                      <span className="text-xl grayscale">🤗</span>
                    ) : (
                      label
                    )}
                  </a>
                ))}
              </div>
            )}
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="leading-4 wrap-anywhere">
                {settings.email}
              </a>
            )}
            {settings.phone && <a href={`tel:${settings.phone}`}>{settings.phone}</a>}
          </div>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap justify-between gap-2 border-t border-border pt-6 text-xs leading-[17px]">
        <span>{owner}</span>
        {registration && (
          <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">
            {registration}
          </a>
        )}
      </div>
    </footer>
  )
}
