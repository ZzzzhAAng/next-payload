import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageBlocks } from '@/components/spatialverse/PageBlocks'
import { JsonLd } from '@/components/seo/JsonLd'
import { getPage, getSiteSettings } from '@/lib/api'
import { isLocale } from '@/lib/i18n'
import { breadcrumbJsonLd } from '@/lib/seo/schema'
import { buildMetadata } from '@/lib/seo/metadata'
import { canonicalURL } from '@/lib/site-url'
import { uiStrings } from '@/lib/ui'

// Dynamic params are not known at build time; let the request block instead
// of streaming, so missing pages can answer with a real 404 status.
export const instant = false

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/[...slug]'>): Promise<Metadata> {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    return {}
  }

  const page = await getPage(slug.join('/'))

  if (!page) {
    return {}
  }

  const settings = await getSiteSettings()

  return buildMetadata({
    locale,
    path: `/${slug.join('/')}`,
    title: page.title[locale],
    seo: page.seo[locale],
    settings,
  })
}

/** Generic CMS page route, e.g. /zh/solutions, /zh/solutions/ai-agent, /zh/about. */
export default async function GenericPage({ params }: PageProps<'/[locale]/[...slug]'>) {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  const page = await getPage(slug.join('/'))

  if (!page) {
    notFound()
  }

  const path = `/${slug.join('/')}`
  const ui = uiStrings(locale)

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: ui.home, url: canonicalURL(locale, '/') },
          { name: page.title[locale], url: canonicalURL(locale, path) },
        ])}
      />
      <PageBlocks path={path} blocks={page.content[locale]} locale={locale} />
    </>
  )
}
