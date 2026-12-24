import { notFound } from 'next/navigation'

import { PostDetail } from '@/components/post/PostDetail'
import { isLocale } from '@/lib/i18n'

export const instant = false

type Props = PageProps<'/[locale]/updates/[slug]'>

export default async function UpdatesDetailPage({ params }: Props) {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return <PostDetail categorySlug="updates" locale={locale} slug={slug} />
}
