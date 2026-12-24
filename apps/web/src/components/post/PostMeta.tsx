import type { CategoryDTO, Locale } from '@repo/types'
import Link from 'next/link'

import { formatDate } from '@/lib/format'
import { localePath } from '@/lib/i18n'

export function PostMeta({
  category,
  publishedAt,
  locale,
}: {
  category: CategoryDTO | null
  publishedAt: string | null
  locale: Locale
}) {
  const date = formatDate(publishedAt, locale)

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-soft">
      {category ? (
        <Link
          href={localePath(locale, `/${category.slug}`)}
          className="rounded-full bg-accent/10 px-3 py-1 font-medium text-accent"
        >
          {category.name[locale]}
        </Link>
      ) : null}
      {date ? (
        <time dateTime={publishedAt ?? undefined} className="text-soft">
          {date}
        </time>
      ) : null}
    </div>
  )
}
