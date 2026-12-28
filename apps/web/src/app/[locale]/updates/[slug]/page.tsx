import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PostDetail } from '@/components/post/PostDetail'
import { getPost, getSiteSettings } from '@/lib/api'
import { isLocale } from '@/lib/i18n'
import { buildMetadata } from '@/lib/seo/metadata'

export const instant = false

type Props = PageProps<'/[locale]/updates/[slug]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    return {}
  }

  const [post, settings] = await Promise.all([getPost(slug), getSiteSettings()])

  if (!post || post.category?.slug !== 'updates') {
    return {}
  }

  return buildMetadata({
    locale,
    path: `/updates/${post.slug}`,
    title: post.title[locale],
    description: post.excerpt[locale],
    seo: post.seo[locale],
    settings,
    image: post.coverImage,
    article: { publishedTime: post.publishedAt, modifiedTime: post.updatedAt },
  })
}

export default async function UpdatesDetailPage({ params }: Props) {
  const { locale, slug } = await params

  if (!isLocale(locale)) {
    notFound()
  }

  return <PostDetail categorySlug="updates" locale={locale} slug={slug} />
}
