import { notFound } from 'next/navigation'

import { Blocks } from '@/components/blocks'
import { getPage } from '@/lib/api'
import { isLocale } from '@/lib/i18n'

// Dynamic params are not known at build time; let the request block instead
// of streaming, so missing pages can answer with a real 404 status.
export const instant = false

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

  return <Blocks blocks={page.content[locale]} locale={locale} />
}
