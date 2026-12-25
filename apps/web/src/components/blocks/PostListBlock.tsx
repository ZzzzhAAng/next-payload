import type { Locale, PostListBlockDTO } from '@repo/types'
import Link from 'next/link'

import { PostCard } from '@/components/post/PostCard'
import { getPosts } from '@/lib/api'
import { Reveal } from '@/components/motion/Reveal'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

export async function PostListBlock({
  block,
  locale,
}: {
  block: PostListBlockDTO
  locale: Locale
}) {
  const list = await getPosts({
    category: block.category ?? undefined,
    limit: block.limit,
  })

  if (list.docs.length === 0) {
    return null
  }

  const ui = uiStrings(locale)

  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-6 flex items-end justify-between gap-4">
        {block.heading ? (
          <h2 className="font-heading text-3xl font-bold text-heading">{block.heading}</h2>
        ) : (
          <span />
        )}
        {block.category ? (
          <Link
            href={localePath(locale, `/${block.category}`)}
            className="text-sm font-medium text-accent hover:underline"
          >
            {ui.allPosts}
          </Link>
        ) : null}
      </div>
      <Reveal delay={100}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.docs.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      </Reveal>
    </section>
  )
}
