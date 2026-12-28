import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HomeBlocks } from '@/components/home/HomeBlocks'
import { JsonLd } from '@/components/seo/JsonLd'
import { getPage, getSiteSettings } from '@/lib/api'
import { isLocale } from '@/lib/i18n'
import { breadcrumbJsonLd, organizationJsonLd, webSiteJsonLd } from '@/lib/seo/schema'
import { buildMetadata } from '@/lib/seo/metadata'
import { canonicalURL } from '@/lib/site-url'
import { uiStrings } from '@/lib/ui'

// Convention: the page whose slug is "home" is rendered at the locale root.
const HOME_SLUG = 'home'

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params

  if (!isLocale(locale)) {
    return {}
  }

  const [page, settings] = await Promise.all([getPage(HOME_SLUG), getSiteSettings()])

  if (!page) {
    return {}
  }

  return buildMetadata({
    locale,
    path: '/',
    title: page.title[locale],
    seo: page.seo[locale],
    settings,
  })
}

export default async function LocaleHomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const [page, settings] = await Promise.all([getPage(HOME_SLUG), getSiteSettings()])
  const ui = uiStrings(locale)

  if (!page) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-heading text-2xl font-semibold text-heading">
          {settings.siteName[locale] || ui.emptyHomeTitle}
        </h1>
        <p className="mt-4 leading-7 text-muted">{ui.emptyHomeBody}</p>
      </section>
    )
  }

  return (
    <>
      <JsonLd
        data={[
          organizationJsonLd(settings, locale),
          webSiteJsonLd(settings, locale),
          breadcrumbJsonLd([{ name: ui.home, url: canonicalURL(locale, '/') }]),
        ]}
      />
      <HomeBlocks blocks={page.content[locale]} locale={locale} />
    </>
  )
}
