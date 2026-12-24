import { notFound } from 'next/navigation'

import { Blocks } from '@/components/blocks'
import { getPage, getSiteSettings } from '@/lib/api'
import { isLocale } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

// Convention: the page whose slug is "home" is rendered at the locale root.
const HOME_SLUG = 'home'

export default async function LocaleHomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const page = await getPage(HOME_SLUG)

  if (!page) {
    const settings = await getSiteSettings()
    const ui = uiStrings(locale)

    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-heading text-2xl font-semibold text-heading">
          {settings.siteName[locale] || ui.emptyHomeTitle}
        </h1>
        <p className="mt-4 leading-7 text-muted">{ui.emptyHomeBody}</p>
      </section>
    )
  }

  return <Blocks blocks={page.content[locale]} locale={locale} />
}
