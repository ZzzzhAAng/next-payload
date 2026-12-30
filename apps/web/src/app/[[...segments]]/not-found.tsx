'use client'

import { usePathname } from 'next/navigation'

export default function MissingContent() {
  const en = /^\/en(?:\/|$)/.test(usePathname())
  return (
    <section className="site-width py-24 text-center">
      <p className="text-sm font-medium text-teal-800">404</p>
      <h1 className="mt-3 text-3xl font-semibold">{en ? 'Page not found' : '页面不存在'}</h1>
      <a href={en ? '/en' : '/zh'} className="mt-6 inline-block underline">
        {en ? 'Return home' : '返回首页'}
      </a>
    </section>
  )
}
