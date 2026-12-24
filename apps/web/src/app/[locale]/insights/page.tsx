import { notFound } from 'next/navigation'

import { PostIndex } from '@/components/post/PostIndex'
import { isLocale } from '@/lib/i18n'

export const instant = false

type Props = PageProps<'/[locale]/insights'>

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
