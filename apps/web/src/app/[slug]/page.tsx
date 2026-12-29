import { isPageSlug } from '@repo/types/page'
import { notFound } from 'next/navigation'

import { Blocks } from '@/components/blocks'
import { getPage } from '@/lib/api'
import { pageMetadata } from '@/lib/metadata'

async function getSlug(params: PageProps<'/[slug]'>['params']) {
  const { slug: segment } = await params
  // Dynamic params may still be percent-encoded. Preview searchParams are already decoded.
  let slug: string
  try {
    slug = decodeURIComponent(segment)
  } catch {
    notFound()
  }
  if (!isPageSlug(slug)) notFound()
  return slug
}

export async function generateMetadata({ params }: PageProps<'/[slug]'>) {
  return pageMetadata(await getSlug(params))
}

export default async function Page({ params }: PageProps<'/[slug]'>) {
  const page = await getPage(await getSlug(params))
  if (!page) {
    notFound()
  }

  return <Blocks blocks={page.content} />
}
