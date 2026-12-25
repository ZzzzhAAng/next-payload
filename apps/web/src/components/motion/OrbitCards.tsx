'use client'

import type { CardGridBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

/**
 * The "solutions orbit" from the original homepage: cards are placed on an
 * ellipse and rotate as the page scrolls (with an ease-out follow). Positions
 * are computed in JS so the ring stays responsive; opacity/z-index follow the
 * depth (front items brighter & on top).
 *
 * Disabled for `prefers-reduced-motion` — cards fall back to a plain grid.
 */
export function OrbitCards({ block, locale }: { block: CardGridBlockDTO; locale: Locale }) {
  const orbitRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const ui = uiStrings(locale)
  const cards = block.cards

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const orbit = orbitRef.current
    if (!orbit) return

    let raf = 0
    let angle = 0
    let current = 0

    const update = () => {
      raf = 0

      const width = orbit.clientWidth
      const height = orbit.clientHeight
      if (!width || !height) return

      const radiusX = Math.max(120, Math.min(width * 0.4, 420))
      const radiusY = Math.max(90, Math.min(height * 0.36, 170))

      angle = (window.scrollY / window.innerHeight) * 1.2
      const delta = angle - current
      current += delta * 0.08

      cards.forEach((_, index) => {
        const a = (index / cards.length) * Math.PI * 2 + current
        const x = width / 2 + radiusX * Math.cos(a)
        const y = height / 2 + radiusY * Math.sin(a)
        const depth = (Math.sin(a) + 1) / 2

        const el = itemRefs.current[index]
        if (!el) return

        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.88 + depth * 0.22).toFixed(3)})`
        el.style.opacity = String((0.45 + depth * 0.55).toFixed(3))
        el.style.zIndex = String(Math.round(1 + depth * 20))
      })

      if (Math.abs(angle - current) > 0.001) {
        raf = requestAnimationFrame(update)
      }
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()

    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [cards])

  return (
    <>
      <div
        ref={orbitRef}
        className="relative mx-auto hidden h-[460px] w-full max-w-[1000px] md:block"
        aria-label="SpatialVerse solutions"
      >
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 w-56 -translate-x-1/2 -translate-y-1/2 text-center">
          {block.linkLabel ? (
            <p className="font-heading text-xl font-semibold text-heading">{block.linkLabel}</p>
          ) : null}
          {block.linkHref ? (
            <Link
              href={localePath(locale, block.linkHref)}
              className="pointer-events-auto mt-2 inline-block text-sm font-medium text-accent hover:underline"
            >
              {ui.learnMore} →
            </Link>
          ) : null}
        </div>

        {cards.map((card, index) => (
          <div
            key={index}
            ref={(el) => {
              itemRefs.current[index] = el
            }}
            className="absolute left-0 top-0 will-change-transform"
          >
            <Link
              href={card.href ? localePath(locale, card.href) : '#'}
              className="block text-center"
            >
              {card.icon ? (
                <Image
                  src={card.icon.url}
                  alt={card.icon.alt}
                  width={card.icon.width ?? 325}
                  height={card.icon.height ?? 325}
                  className="h-40 w-40 object-contain"
                />
              ) : null}
              <span className="mt-2 block text-sm font-semibold text-heading">{card.title}</span>
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 md:hidden">
        {cards.map((card, index) => (
          <Link
            key={index}
            href={card.href ? localePath(locale, card.href) : '#'}
            className="block rounded-card border border-border bg-surface p-6 text-center shadow-card"
          >
            {card.icon ? (
              <Image
                src={card.icon.url}
                alt={card.icon.alt}
                width={card.icon.width ?? 240}
                height={card.icon.height ?? 240}
                className="mx-auto h-32 w-32 object-contain"
              />
            ) : null}
            <h3 className="mt-3 font-heading text-lg font-semibold text-heading">{card.title}</h3>
          </Link>
        ))}
      </div>
    </>
  )
}
