'use client'

import { type Language, languageTag } from '@repo/types/page'
import { usePathname, useSearchParams } from 'next/navigation'

export function LanguageSwitch({ lang }: { lang: Language }) {
  const other = lang === 'en' ? 'zh' : 'en'
  const path = usePathname().replace(/^\/(zh|en)(?=\/|$)/, '')
  const query = useSearchParams().toString()
  return (
    <a
      className="shrink-0 rounded-full border border-zinc-300 px-3 py-1 text-sm font-medium hover:border-teal-800 hover:text-teal-800"
      href={`/${other}${path}${query ? '?' + query : ''}`}
      hrefLang={languageTag(other)}
      lang={languageTag(other)}
    >
      {other === 'en' ? 'English' : '中文'}
    </a>
  )
}
