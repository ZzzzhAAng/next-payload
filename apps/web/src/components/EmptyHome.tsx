import type { Language } from '@repo/types/page'

export function EmptyHome({ siteName, lang }: { siteName: string | null; lang: Language }) {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold text-zinc-900">{siteName ?? 'next-payload'}</h1>
      <p className="mt-4 leading-7 text-zinc-600">
        {lang === 'en'
          ? 'Publish a page with the slug “home” in Payload Admin to set up the homepage.'
          : '还没有首页内容。请在 Payload Admin 创建并发布一个 slug 为 home 的页面。'}
      </p>
    </section>
  )
}
