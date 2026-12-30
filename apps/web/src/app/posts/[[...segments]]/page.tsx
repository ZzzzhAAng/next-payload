import { isPageSlug, positiveInteger, postPath, postsPath } from '@repo/types/page'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Article, ArticleIndex } from '@/components/Articles'
import { getCategories, getPost, getPosts, getSiteSettings } from '@/lib/api'
import { contentMetadata } from '@/lib/metadata'

type Props = PageProps<'/posts/[[...segments]]'>

function decode(segment: string) {
  try {
    return decodeURIComponent(segment)
  } catch {
    notFound()
  }
}

const read = cache(async (category: string | undefined, slug: string | undefined, page: number) => {
  if (slug && category) {
    const post = await getPost(category, slug)
    if (!post) notFound()
    return { kind: 'article' as const, post, path: postPath(category, slug) }
  }
  const [categories, list] = await Promise.all([getCategories(), getPosts(category, page)])
  const current = categories.find((item) => item.slug === category)
  if (!list || (category && !current)) notFound()
  return { kind: 'index' as const, categories, current, list, path: postsPath(category) }
})

async function route({ params, searchParams }: Props) {
  const { segments = [] } = await params
  const decoded = segments.map(decode)
  if (decoded.length > 2 || !decoded.every(isPageSlug)) notFound()
  const [category, slug] = decoded
  const rawPage = (await searchParams).page
  const page = slug || rawPage === undefined ? 1 : positiveInteger(rawPage, 1_000_000)
  if (!page) notFound()
  return read(category, slug, page)
}

export async function generateMetadata(props: Props) {
  const [result, settings] = await Promise.all([route(props), getSiteSettings()])
  if (result.kind === 'article') return contentMetadata(settings, result.path, result.post)
  const page = result.list.page
  const suffix = page > 1 ? `?page=${page}` : ''
  const title = result.current?.title || '全部文章'
  return contentMetadata(settings, result.path + suffix, {
    title: page > 1 ? `${title} · 第 ${page} 页` : title,
  })
}

export default async function PostsPage(props: Props) {
  const result = await route(props)
  if (result.kind === 'article') return <Article post={result.post} />
  return <ArticleIndex {...result} />
}
