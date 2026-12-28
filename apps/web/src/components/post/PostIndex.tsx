import type { Locale } from '@repo/types'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/seo/JsonLd'
import { getCategories, getPosts } from '@/lib/api'
import { breadcrumbJsonLd } from '@/lib/seo/schema'
import { canonicalURL } from '@/lib/site-url'
import { uiStrings } from '@/lib/ui'

import { Pagination } from './Pagination'
import { PostCard } from './PostCard'

const PAGE_SIZE = 9

export async function PostIndex({
  categorySlug,
  locale,
  page,
}: {
  categorySlug: string
  locale: Locale
  page: number
}) {
  const [categories, list] = await Promise.all([
    getCategories(),
    getPosts({ category: categorySlug, page, limit: PAGE_SIZE }),
  ])

  const category = categories.find((item) => item.slug === categorySlug)

  if (!category) {
    notFound()
  }

  const ui = uiStrings(locale)

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: ui.home, url: canonicalURL(locale, '/') },
          { name: category.name[locale], url: canonicalURL(locale, `/${categorySlug}`) },
        ])}
      />
      <header className="mb-10 max-w-2xl">
        <h1 className="font-heading text-4xl font-bold text-heading">{category.name[locale]}</h1>
        {category.description[locale] ? (
          <p className="mt-4 text-lg leading-8 text-muted">{category.description[locale]}</p>
        ) : null}
      </header>

      {list.docs.length === 0 ? (
        <p className="py-16 text-center text-soft">{ui.noPosts}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.docs.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}

      <Pagination
        locale={locale}
        page={list.page}
        totalPages={list.totalPages}
        basePath={`/${categorySlug}`}
      />
    </div>
  )
}
