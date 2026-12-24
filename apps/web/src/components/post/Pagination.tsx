import type { Locale } from '@repo/types'
import Link from 'next/link'

import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

export function Pagination({
  locale,
  page,
  totalPages,
  basePath,
}: {
  locale: Locale
  page: number
  totalPages: number
  basePath: string
}) {
  if (totalPages <= 1) {
    return null
  }

  const ui = uiStrings(locale)
  const href = (target: number) =>
    target <= 1
      ? localePath(locale, basePath)
      : `${localePath(locale, basePath)}?page=${target}`

  return (
    <nav className="mt-10 flex items-center justify-center gap-4 text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="rounded-full border border-border px-4 py-1.5 text-muted hover:text-heading">
          {ui.previousPage}
        </Link>
      ) : null}
      <span className="text-soft">
        {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className="rounded-full border border-border px-4 py-1.5 text-muted hover:text-heading">
          {ui.nextPage}
        </Link>
      ) : null}
    </nav>
  )
}
