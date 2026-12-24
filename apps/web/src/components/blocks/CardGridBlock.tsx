import type { CardGridBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { localePath } from '@/lib/i18n'

export function CardGridBlock({
  block,
  locale,
}: {
  block: CardGridBlockDTO
  locale: Locale
}) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {block.cards.map((card, index) => {
          const body = (
            <>
              {card.icon ? (
                <Image
                  src={card.icon.url}
                  alt={card.icon.alt}
                  width={card.icon.width ?? 64}
                  height={card.icon.height ?? 64}
                  className="h-14 w-14 rounded-xl object-cover"
                />
              ) : null}
              <h3 className="mt-4 font-heading text-lg font-semibold text-heading">
                {card.title}
              </h3>
              {card.description ? (
                <p className="mt-2 text-sm leading-6 text-muted">{card.description}</p>
              ) : null}
            </>
          )

          const className =
            'block rounded-card border border-border bg-surface p-6 shadow-card transition-transform hover:-translate-y-0.5'

          return card.href ? (
            <Link key={index} href={localePath(locale, card.href)} className={className}>
              {body}
            </Link>
          ) : (
            <div key={index} className={className}>
              {body}
            </div>
          )
        })}
      </div>
    </section>
  )
}
