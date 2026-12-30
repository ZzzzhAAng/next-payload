import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@repo/types/page'
import { Article, ArticleIndex } from '@/components/Articles'
import { Blocks } from '@/components/blocks'
import { EmptyHome } from '@/components/EmptyHome'
import { Preview } from '@/components/Preview'
import { StructuredData } from '@/components/StructuredData'
import { getSiteSettings } from '@/lib/api'
import { contentMetadata } from '@/lib/metadata'
import { resolveRoute } from '@/lib/routes'

type Props = PageProps<'/[[...segments]]'>

export async function generateMetadata(props: Props): Promise<Metadata> {
  const route = await resolveRoute(props)
  if (!route) return { robots: { index: false } }
  const { lang, result } = route
  if (result.kind === 'preview')
    return {
      title: lang === 'en' ? 'Draft preview' : '草稿预览',
      robots: { index: false, follow: false },
    }
  const settings = await getSiteSettings(lang)
  if (result.kind === 'empty')
    return { title: settings.siteName || 'next-payload', robots: { index: false } }
  return contentMetadata(settings, lang, result.path, result.content)
}

export default async function Page(props: Props) {
  const route = await resolveRoute(props)
  if (!route) notFound()
  const { lang, result } = route
  if (result.kind === 'preview') return <Preview query={result.query} lang={lang} />
  const settings = await getSiteSettings(lang)
  if (result.kind === 'empty') return <EmptyHome siteName={settings.siteName} lang={lang} />
  const fallback =
    result.kind !== 'index' && result.content.contentLanguage === 'zh' && lang === 'en'
  return (
    <>
      {!fallback && (
        <StructuredData
          settings={settings}
          lang={lang}
          path={result.path}
          content={result.content}
        />
      )}
      {fallback && (
        <p role="status" className="site-width pt-6 text-sm text-zinc-600">
          English translation pending. Showing the original in Chinese.
        </p>
      )}
      <div lang={fallback ? 'zh-CN' : undefined}>
        {result.kind === 'article' && <Article post={result.content} lang={lang} />}
        {result.kind === 'page' && <Blocks blocks={result.content.content} lang={lang} />}
        {result.kind === 'index' && (
          <ArticleIndex {...result} lang={lang} path={localizedPath(result.basePath, lang)} />
        )}
      </div>
    </>
  )
}
