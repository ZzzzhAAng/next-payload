import type { Locale, PostDTO } from '@repo/types'

import { getPosts } from '@/lib/api'
import { uiStrings } from '@/lib/ui'

import { PostCard } from './PostCard'

export async function RelatedPosts({
  post,
  locale,
}: {
  post: PostDTO
  locale: Locale
}) {
  if (!post.category) {
    return null
  }

  const list = await getPosts({ category: post.category.slug, limit: 4 })
  const docs = list.docs.filter((doc) => doc.id !== post.id).slice(0, 3)

  if (docs.length === 0) {
    return null
  }

  return (
    <section className="mt-16 border-t border-border pt-10">
      <h2 className="font-heading text-2xl font-bold text-heading">
        {uiStrings(locale).relatedPosts}
      </h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {docs.map((doc) => (
          <PostCard key={doc.id} post={doc} locale={locale} />
        ))}
      </div>
    </section>
  )
}
