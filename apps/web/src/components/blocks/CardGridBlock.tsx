import type { CardGridBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { OrbitCards } from '@/components/motion/OrbitCards'
import { Reveal } from '@/components/motion/Reveal'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

export function CardGridBlock({
  block,
  locale,
}: {
  block: CardGridBlockDTO
  locale: Locale
}) {
  const ui = uiStrings(locale)

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <Reveal className="max-w-2xl">
        {block.label ? (
          <p className="text-sm font-semibold tracking-[0.18em] text-accent-strong">
            {block.label}
          </p>
        ) : null}
        {block.heading ? (
          <h2 className="mt-3 font-heading text-4xl font-bold text-heading sm:text-5xl">
            {block.heading}
          </h2>
        ) : null}
        {block.description ? (
          <p className="mt-4 text-lg leading-8 text-muted">{block.description}</p>
        ) : null}
        {/* In orbit layout the link is rendered in the ring's centre instead. */}
        {block.layout !== 'orbit' && block.linkLabel && block.linkHref ? (
          <Link
            href={localePath(locale, block.linkHref)}
            className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
          >
            {block.linkLabel}
          </Link>
        ) : null}
      </Reveal>

      {block.layout === 'orbit' ? (
        <Reveal delay={100}>
          <OrbitCards block={block} locale={locale} />
        </Reveal>
      ) : (
        <Reveal delay={100}>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {block.cards.map((card, index) => {
              const body = (
                <>
                  {card.icon ? (
                    <Image
                      src={card.icon.url}
                      alt={card.icon.alt}
                      width={card.icon.width ?? 240}
                      height={card.icon.height ?? 240}
                      className="mx-auto h-40 w-40 object-contain"
                    />
                  ) : null}
                  <h3 className="mt-4 text-center font-heading text-lg font-semibold text-heading">
                    {card.title}
                  </h3>
                  {card.description ? (
                    <p className="mt-2 text-sm leading-6 text-muted">{card.description}</p>
                  ) : null}
                  {card.href ? (
                    <span className="mt-4 block text-center text-sm font-medium text-accent">
                      {ui.learnMore} →
                    </span>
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
        </Reveal>
      )}
    </section>
  )
}
