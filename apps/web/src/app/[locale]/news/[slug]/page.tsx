import { notFound } from 'next/navigation'

import { PostDetail } from '@/components/post/PostDetail'
import { isLocale } from '@/lib/i18n'

export const instant = false

type Props = PageProps<'/[locale]/news/[slug]'>

export default async function NewsDetailPage({ params }: Props) {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return <PostDetail categorySlug="news" locale={locale} slug={slug} />
}
