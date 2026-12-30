import { type Language, isPagePath, positiveInteger } from '@repo/types/page'
import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'

import { Blocks } from '@/components/blocks'
import { Article } from '@/components/Articles'
import { getDraftPage, getDraftPost } from '@/lib/api'

import type { Query } from '@/lib/routes'

function PreviewMessage({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24 text-center leading-7 text-zinc-600">
      {children}
    </section>
  )
}

export async function Preview({ query, lang }: { query: Query; lang: Language }) {
  const { slug, type, id } = query
  const token = (await cookies()).get('payload-token')
  const cookie = token ? `payload-token=${token.value}` : null
  const documentID = positiveInteger(id)
  const pageSlug = type === undefined && id === undefined && isPagePath(slug) ? slug : null
  if (!pageSlug && !((type === 'page' || type === 'post') && documentID && slug === undefined))
    notFound()

  if (!cookie) {
    return (
      <PreviewMessage>
        {lang === 'en'
          ? 'Preview unavailable. Sign in to the CMS and open Preview from the editor.'
          : '没有找到可预览的页面，或当前账号没有权限。请先登录 CMS 并通过 Admin 的 Preview 按钮打开。'}
      </PreviewMessage>
    )
  }

  const target = type === 'page' ? documentID : pageSlug
  const page = target ? await getDraftPage(target, cookie, lang) : null
  const post = type === 'post' && documentID ? await getDraftPost(documentID, cookie, lang) : null
  if (!page && !post) notFound()
  return (
    <>
      <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-sm text-amber-800">
        {lang === 'en' ? 'Draft preview' : '草稿预览'}（{page?._status ?? post?._status}）
      </div>
      {page && <Blocks lang={lang} blocks={page.content} />}
      {post && <Article lang={lang} post={post} />}
    </>
  )
}
