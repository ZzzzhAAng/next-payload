import Link from 'next/link'

import { defaultLocale } from '@/lib/i18n'

export default function LocaleNotFound() {
  return (
    <section className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="font-heading text-3xl font-bold text-heading">
        404 — 页面不存在 / Page not found
      </h1>
      <p className="mt-4 text-muted">
        你访问的页面可能已被移动或删除。 / The page may have been moved or deleted.
      </p>
      <Link
        href={`/${defaultLocale}`}
        className="mt-8 inline-block rounded-pill bg-accent px-6 py-3 text-sm font-medium text-white"
      >
        返回首页 / Home
      </Link>
    </section>
  )
}
