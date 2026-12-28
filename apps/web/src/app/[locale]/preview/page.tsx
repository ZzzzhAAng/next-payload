import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { Suspense } from 'react'

import { Blocks } from '@/components/blocks'
import { HomeBlocks } from '@/components/home/HomeBlocks'
import { PageBlocks } from '@/components/spatialverse/PageBlocks'
import { getDraftPage, getDraftPost } from '@/lib/api'
import { isLocale } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

export const metadata: Metadata = { robots: { index: false, follow: false } }

type Props = PageProps<'/[locale]/preview'>

function PreviewMessage({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24 text-center leading-7 text-muted">
      {children}
    </section>
  )
}

async function PreviewContent({ params, searchParams }: Props) {
  const { locale } = await params
  const search = await searchParams

  if (!isLocale(locale)) {
    notFound()
  }

  const ui = uiStrings(locale)
  const slug = typeof search.slug === 'string' ? search.slug : null

  if (!slug) {
    return <PreviewMessage>{ui.previewUnavailable}</PreviewMessage>
  }

  const cookie = (await cookies())
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join('; ')

  if (search.type === 'post') {
    const post = await getDraftPost(slug, cookie)

    if (!post) {
      return <PreviewMessage>{ui.previewNotFound}</PreviewMessage>
    }

    return (
      <>
        <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-sm text-amber-800">
          {ui.draftPreview(post._status)}
        </div>
        <article className="mx-auto max-w-4xl px-6 py-12">
          <h1 className="font-heading text-3xl font-bold text-heading">{post.title[locale]}</h1>
          <div className="mt-6">
            <Blocks blocks={post.content[locale]} locale={locale} />
          </div>
        </article>
      </>
    )
  }

  const page = await getDraftPage(slug, cookie)

  if (!page) {
    return <PreviewMessage>{ui.previewNotFound}</PreviewMessage>
  }

  return (
    <>
      <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-sm text-amber-800">
        {ui.draftPreview(page._status)}
      </div>
      {slug === 'home' ? (
        <HomeBlocks blocks={page.content[locale]} locale={locale} />
      ) : (
        <PageBlocks path={`/${slug}`} blocks={page.content[locale]} locale={locale} />
      )}
    </>
  )
}

export default function PreviewPage(props: Props) {
  return (
    <Suspense fallback={<PreviewMessage>…</PreviewMessage>}>
      <PreviewContent {...props} />
    </Suspense>
  )
}
