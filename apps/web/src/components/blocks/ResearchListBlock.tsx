'use client'

import type { Locale, ResearchListBlockDTO } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'

import { Reveal } from '@/components/motion/Reveal'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

export function ResearchListBlock({
  block,
  locale,
}: {
  block: ResearchListBlockDTO
  locale: Locale
}) {
  const ui = uiStrings(locale)
  const trackRef = useRef<HTMLDivElement>(null)

  const scrollBy = (direction: 1 | -1) => {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: 'smooth' })
  }

  return (
    <section className="py-16">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="max-w-2xl">
          {block.label ? (
            <p className="text-sm font-semibold tracking-[0.18em] text-accent-strong">
              {block.label}
            </p>
          ) : null}
          <h2 className="mt-3 font-heading text-4xl font-bold text-heading sm:text-5xl">
            {block.heading}
          </h2>
          {block.description ? (
            <p className="mt-4 text-lg leading-8 text-muted">{block.description}</p>
          ) : null}
          {block.linkLabel && block.linkHref ? (
            <Link
              href={localePath(locale, block.linkHref)}
              className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
            >
              {block.linkLabel}
            </Link>
          ) : null}
        </Reveal>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            aria-label="Previous"
            onClick={() => scrollBy(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-lg text-muted transition-colors hover:text-heading"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => scrollBy(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-lg text-muted transition-colors hover:text-heading"
          >
            ›
          </button>
        </div>

        <Reveal delay={100}>
        <div ref={trackRef} className="mt-4 flex snap-x gap-5 overflow-x-auto pb-4">
          {block.items.map((item, index) => (
            <article
              key={index}
              className="w-[340px] shrink-0 snap-start rounded-card border border-border bg-surface p-5 shadow-card"
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-accent">{ui.learnMore} →</span>
                <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                  {[item.year, item.venue].filter(Boolean).join(' ')}
                </span>
              </div>

              {item.image ? (
                <Image
                  src={item.image.url}
                  alt={item.image.alt}
                  width={item.image.width ?? 600}
                  height={item.image.height ?? 400}
                  className="mt-4 h-44 w-full rounded-md object-contain"
                />
              ) : null}

              <h3 className="mt-4 font-heading text-base font-semibold leading-6 text-heading">
                {item.href ? (
                  <Link href={localePath(locale, item.href)} className="hover:text-accent">
                    {item.title}
                  </Link>
                ) : (
                  item.title
                )}
              </h3>
            </article>
          ))}
        </div>
        </Reveal>
      </div>
    </section>
  )
}
