import { isPageSlug } from '@repo/types/page'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'
import { Suspense } from 'react'

import { Blocks } from '@/components/blocks'
import { getDraftPage } from '@/lib/api'

type PreviewSearchParams = Promise<Record<string, string | string[] | undefined>>

export const metadata: Metadata = {
  title: '草稿预览',
  robots: { index: false, follow: false },
}

function PreviewMessage({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24 text-center leading-7 text-zinc-600">
      {children}
    </section>
  )
}

async function PreviewContent({ searchParams }: { searchParams: PreviewSearchParams }) {
  const { slug } = await searchParams

  if (!isPageSlug(slug)) {
    return <PreviewMessage>预览不可用，请检查页面路径是否有效。</PreviewMessage>
  }

  const token = (await cookies()).get('payload-token')
  const page = token ? await getDraftPage(slug, `payload-token=${token.value}`) : null

  if (!page) {
    return (
      <PreviewMessage>
        没有找到可预览的页面，或当前账号没有权限。请先登录 CMS 并通过 Admin 的 Preview 按钮打开。
      </PreviewMessage>
    )
  }

  return (
    <>
      <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-sm text-amber-800">
        草稿预览（{page._status}）
      </div>
      <Blocks blocks={page.content} />
    </>
  )
}

export default function PreviewPage({ searchParams }: { searchParams: PreviewSearchParams }) {
  return (
    <Suspense fallback={<PreviewMessage>正在加载预览…</PreviewMessage>}>
      <PreviewContent searchParams={searchParams} />
    </Suspense>
  )
}
