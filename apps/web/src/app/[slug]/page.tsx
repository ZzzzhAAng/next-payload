import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { Blocks } from '@/components/blocks'
import { getPage } from '@/lib/api'
import { defaultLocale } from '@/lib/i18n'

type Props = PageProps<'/[slug]'>

async function PageContent({ params }: Pick<Props, 'params'>) {
  const { slug } = await params
  const page = await getPage(slug)

  if (!page) {
    notFound()
  }

  return <Blocks blocks={page.content[defaultLocale]} />
}

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <p className="mx-auto max-w-3xl px-6 py-24 text-center text-zinc-500">正在加载…</p>
      }
    >
      <PageContent params={params} />
    </Suspense>
  )
}
