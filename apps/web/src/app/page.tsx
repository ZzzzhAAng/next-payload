import { HOME_SLUG } from '@repo/types/page'

import { Blocks } from '@/components/blocks'
import { getPage, getSiteSettings } from '@/lib/api'
import { pageMetadata } from '@/lib/metadata'

export function generateMetadata() {
  return pageMetadata(HOME_SLUG)
}

export default async function HomePage() {
  const [settings, page] = await Promise.all([getSiteSettings(), getPage(HOME_SLUG)])

  if (!page) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold text-zinc-900">
          {settings.siteName ?? 'next-payload'}
        </h1>
        <p className="mt-4 leading-7 text-zinc-600">
          还没有首页内容。请在 Payload Admin 创建并发布一个 slug 为 <code>home</code> 的页面。
        </p>
      </section>
    )
  }

  return <Blocks blocks={page.content} />
}
