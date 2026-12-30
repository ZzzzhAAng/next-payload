import type { CategoryCountDTO, PostCardDTO, PostDTO, PostListDTO } from '@repo/types'
import { type Language, languageTag, postPath, postsPath } from '@repo/types/page'
import Image from 'next/image'
import { RichTextSectionBlock } from './blocks/RichTextSectionBlock'

function PublishedDate({ value, lang }: { lang: Language; value: string | null }) {
  if (!value) return null
  return (
    <time dateTime={value} className="tabular-nums text-zinc-500">
      {new Date(value).toLocaleDateString(languageTag(lang), {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      })}
    </time>
  )
}

export function Article({ post, lang }: { lang: Language; post: PostDTO }) {
  return (
    <article className="py-12 sm:py-20">
      <div className="mx-auto max-w-3xl px-6">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <a
            href={postsPath(post.category?.slug, lang)}
            className="font-medium text-teal-800 hover:underline"
          >
            ← {post.category?.title || (lang === 'en' ? 'All articles' : '全部文章')}
          </a>
          <PublishedDate lang={lang} value={post.publishedAt} />
        </div>
        <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          {post.title}
        </h1>
        {post.excerpt && <p className="mt-6 text-lg leading-8 text-zinc-600">{post.excerpt}</p>}
      </div>
      {post.cover && (
        <Image
          src={post.cover.url}
          alt={post.cover.alt}
          width={post.cover.width ?? 1200}
          height={post.cover.height ?? 800}
          className="mx-auto mt-10 h-auto w-full max-w-5xl sm:rounded-xl"
        />
      )}
      <RichTextSectionBlock block={{ blockType: 'richTextSection', html: post.html }} />
    </article>
  )
}

export function ArticleCards({ posts, lang }: { lang: Language; posts: PostCardDTO[] }) {
  if (!posts.length)
    return (
      <p className="border-y border-zinc-200 py-12 text-zinc-500">
        {lang === 'en' ? 'No published articles yet.' : '暂无已发布的文章。'}
      </p>
    )
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.id}>
          <a
            href={postPath(post.category.slug, post.slug, lang)}
            className="group block border-t border-zinc-300 py-5"
          >
            {post.cover && (
              <div className="mb-5 overflow-hidden rounded-lg">
                <Image
                  src={post.cover.url}
                  alt={post.cover.alt}
                  width={post.cover.width ?? 800}
                  height={post.cover.height ?? 500}
                  sizes="(min-width: 1024px) 340px, (min-width:640px) 45vw, 95vw"
                  className="aspect-[16/10] w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
                />
              </div>
            )}
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-medium text-teal-800">{post.category.title}</span>
              <PublishedDate lang={lang} value={post.publishedAt} />
            </div>
            <h2 className="mt-3 text-xl leading-8 font-semibold tracking-tight group-hover:text-teal-800">
              {post.title}
            </h2>
            {post.excerpt && (
              <p className="mt-2 line-clamp-3 leading-7 text-zinc-600">{post.excerpt}</p>
            )}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function ArticleIndex({
  categories,
  current,
  list,
  path,
  lang,
}: {
  lang: Language
  categories: CategoryCountDTO[]
  current?: CategoryCountDTO
  list: PostListDTO
  path: string
}) {
  const pageLink = (page: number) => (page === 1 ? path : `${path}?page=${page}`)
  return (
    <section className="site-width py-14 sm:py-20">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        {current?.title || (lang === 'en' ? 'All articles' : '全部文章')}
      </h1>
      <nav
        aria-label={lang === 'en' ? 'Categories' : '文章栏目'}
        className="my-10 flex flex-wrap gap-2"
      >
        {[
          {
            id: 0,
            title: lang === 'en' ? 'All' : '全部',
            slug: '',
            count: categories.reduce((total, c) => total + c.count, 0),
          },
          ...categories,
        ].map((item) => (
          <a
            key={item.id}
            href={postsPath(item.slug, lang)}
            aria-current={item.id === (current?.id ?? 0) ? 'page' : undefined}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-sm transition-colors hover:border-teal-700 aria-[current=page]:border-teal-900 aria-[current=page]:bg-teal-900 aria-[current=page]:text-white"
          >
            {item.title}
            <span className="text-xs tabular-nums opacity-75">{item.count}</span>
          </a>
        ))}
      </nav>
      <ArticleCards lang={lang} posts={list.docs} />
      {list.totalPages > 1 && (
        <nav
          aria-label={lang === 'en' ? 'Pagination' : '文章分页'}
          className="mt-12 grid grid-cols-3 border-t border-zinc-200 pt-6 text-sm"
        >
          <span>
            {list.page > 1 && (
              <a rel="prev" href={pageLink(list.page - 1)}>
                ← {lang === 'en' ? 'Previous' : '上一页'}
              </a>
            )}
          </span>
          <span className="text-center tabular-nums">
            {list.page} / {list.totalPages}
          </span>
          <span className="text-right">
            {list.page < list.totalPages && (
              <a rel="next" href={pageLink(list.page + 1)}>
                {lang === 'en' ? 'Next' : '下一页'} →
              </a>
            )}
          </span>
        </nav>
      )}
    </section>
  )
}
