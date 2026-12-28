import { isPageSlug } from '@repo/types/page'
import { notFound } from 'next/navigation'

import { Blocks } from '@/components/blocks'
import { getPage } from '@/lib/api'

export default async function Page({ params }: PageProps<'/[slug]'>) {
  const { slug: segment } = await params
  // Dynamic params may still be percent-encoded. Preview searchParams are already decoded.
  let slug: string
  try {
    slug = decodeURIComponent(segment)
  } catch {
    notFound()
  }
  if (!isPageSlug(slug)) notFound()

  const page = await getPage(slug)
  if (!page) {
    notFound()
  }

  return <Blocks blocks={page.content} />
}
