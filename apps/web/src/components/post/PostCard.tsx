import type { Locale, PostSummaryDTO } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import { PostMeta } from './PostMeta'

export function PostCard({
  post,
  locale,
}: {
  post: PostSummaryDTO
  locale: Locale
}) {
  const categorySlug = post.category?.slug
  const href = localePath(
    locale,
    categorySlug ? `/${categorySlug}/${post.slug}` : `/news/${post.slug}`,
  )
  const ui = uiStrings(locale)

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card">
      {post.coverImage ? (
        <Link href={href} className="block">
          <Image
            src={post.coverImage.url}
            alt={post.coverImage.alt}
            width={post.coverImage.width ?? 1200}
            height={post.coverImage.height ?? 630}
            className="h-44 w-full object-cover"
          />
        </Link>
      ) : null}

      <div className="flex flex-1 flex-col p-5">
        <PostMeta category={post.category} publishedAt={post.publishedAt} locale={locale} />
        <h3 className="mt-3 font-heading text-lg font-semibold text-heading">
          <Link href={href}>{post.title[locale]}</Link>
        </h3>
        {post.excerpt[locale] ? (
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">
            {post.excerpt[locale]}
          </p>
        ) : null}
        <div className="mt-4">
          <Link href={href} className="text-sm font-medium text-accent hover:underline">
            {ui.readMore}
          </Link>
        </div>
      </div>
    </article>
  )
}
