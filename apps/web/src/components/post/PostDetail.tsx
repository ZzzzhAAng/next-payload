import type { Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Blocks } from '@/components/blocks'
import { JsonLd } from '@/components/seo/JsonLd'
import { getPost, getSiteSettings } from '@/lib/api'
import { localePath } from '@/lib/i18n'
import { breadcrumbJsonLd, newsArticleJsonLd } from '@/lib/seo/schema'
import { canonicalURL } from '@/lib/site-url'
import { uiStrings } from '@/lib/ui'

import { PostMeta } from './PostMeta'
import { RelatedPosts } from './RelatedPosts'

export async function PostDetail({
  categorySlug,
  locale,
  slug,
}: {
  categorySlug: string
  locale: Locale
  slug: string
}) {
  const [post, settings] = await Promise.all([getPost(slug), getSiteSettings()])

  if (!post || post.category?.slug !== categorySlug) {
    notFound()
  }

  const ui = uiStrings(locale)
  const path = `/${categorySlug}/${post.slug}`

  return (
    <article className="mx-auto max-w-4xl px-6 py-14">
      <JsonLd
        data={[
          newsArticleJsonLd(post, locale, settings),
          breadcrumbJsonLd([
            { name: ui.home, url: canonicalURL(locale, '/') },
            {
              name: post.category?.name[locale] ?? categorySlug,
              url: canonicalURL(locale, `/${categorySlug}`),
            },
            { name: post.title[locale], url: canonicalURL(locale, path) },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-soft">
        <Link href={localePath(locale, '/')}>{ui.home}</Link>
        <span className="mx-2">/</span>
        <Link href={localePath(locale, `/${categorySlug}`)}>
          {post.category?.name[locale] ?? categorySlug}
        </Link>
      </nav>

      <header>
        <PostMeta category={post.category} publishedAt={post.publishedAt} locale={locale} />
        <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight text-heading">
          {post.title[locale]}
        </h1>
        {post.excerpt[locale] ? (
          <p className="mt-4 text-lg leading-8 text-muted">{post.excerpt[locale]}</p>
        ) : null}
      </header>

      {post.coverImage ? (
        <Image
          src={post.coverImage.url}
          alt={post.coverImage.alt}
          width={post.coverImage.width ?? 1200}
          height={post.coverImage.height ?? 630}
          className="mt-8 h-auto w-full rounded-hero object-cover"
        />
      ) : null}

      <div className="mt-8">
        <Blocks blocks={post.content[locale]} locale={locale} />
      </div>

      <RelatedPosts post={post} locale={locale} />
    </article>
  )
}
