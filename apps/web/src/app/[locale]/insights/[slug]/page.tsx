import { notFound } from 'next/navigation'

import { PostDetail } from '@/components/post/PostDetail'
import { isLocale } from '@/lib/i18n'

export const instant = false

type Props = PageProps<'/[locale]/insights/[slug]'>

export default async function InsightsDetailPage({ params }: Props) {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return <PostDetail categorySlug="insights" locale={locale} slug={slug} />
}
