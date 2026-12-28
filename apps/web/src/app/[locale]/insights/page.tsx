import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PostIndex } from '@/components/post/PostIndex'
import { getCategories, getSiteSettings } from '@/lib/api'
import { isLocale } from '@/lib/i18n'
import { buildMetadata } from '@/lib/seo/metadata'

export const instant = false

type Props = PageProps<'/[locale]/insights'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params

  if (!isLocale(locale)) {
    return {}
  }

  const [categories, settings] = await Promise.all([getCategories(), getSiteSettings()])
  const category = categories.find((item) => item.slug === 'insights')

  if (!category) {
    return {}
  }

  return buildMetadata({
    locale,
    path: '/insights',
    title: category.name[locale],
    description: category.description[locale],
    settings,
  })
}

export default async function InsightsPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { page } = await searchParams

  if (!isLocale(locale)) {
    notFound()
  }

  const pageNumber = typeof page === 'string' ? Number.parseInt(page, 10) : 1

  return (
    <PostIndex
      categorySlug="insights"
      locale={locale}
      page={Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1}
    />
  )
}
