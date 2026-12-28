'use client'

import type { CardGridBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import { desktopMotion, trackScroll, whenMatches } from './motion'
import styles from './OrbitCards.module.css'

const orbitHeight = 460

/** The same list serves as a static grid and, once positioned, a rotating ring. */
export function OrbitCards({ block, locale }: { block: CardGridBlockDTO; locale: Locale }) {
  const orbitRef = useRef<HTMLDivElement>(null)
  const ui = uiStrings(locale)

  useEffect(() => {
    const orbit = orbitRef.current
    if (!orbit) return
    const items = orbit.querySelectorAll('li')
    if (!items.length) return

    return whenMatches(desktopMotion, () => {
      const angle = () => (window.scrollY / window.innerHeight) * 1.2
      let current = angle()
      const stop = trackScroll(() => {
        const width = orbit.clientWidth
        if (!width || !window.innerHeight) return

        const radiusX = Math.min(width * 0.4, 420)
        const radiusY = orbitHeight * 0.36
        const delta = angle() - current
        current += delta * 0.08

        items.forEach((item, index) => {
          const a = (index / items.length) * Math.PI * 2 + current
          const x = width / 2 + radiusX * Math.cos(a)
          const y = orbitHeight / 2 + radiusY * Math.sin(a)
          const depth = (Math.sin(a) + 1) / 2

          item.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.88 + depth * 0.22).toFixed(3)})`
          item.style.opacity = (0.45 + depth * 0.55).toFixed(3)
          item.style.zIndex = String(Math.round(1 + depth * 20))
        })

        if (!orbit.hasAttribute('data-animated')) {
          orbit.style.height = `${orbitHeight}px`
          orbit.dataset.animated = ''
        }
        return Math.abs(delta) > 0.001
      })

      return () => {
        stop()
        delete orbit.dataset.animated
        orbit.style.height = ''
        items.forEach((item) => {
          item.style.transform = ''
          item.style.opacity = ''
          item.style.zIndex = ''
        })
      }
    })
  }, [block.cards])

  return (
    <div ref={orbitRef} className={`${styles.orbit} relative mx-auto mt-8 w-full max-w-[1000px]`}>
      {block.linkLabel || block.linkHref ? (
        <div className={`${styles.center} text-center`}>
          {block.linkLabel ? (
            <p className="font-heading text-xl font-semibold text-heading">{block.linkLabel}</p>
          ) : null}
          {block.linkHref ? (
            <Link
              href={localePath(locale, block.linkHref)}
              className="mt-2 inline-block text-sm font-medium text-accent hover:underline"
            >
              {ui.learnMore} →
            </Link>
          ) : null}
        </div>
      ) : null}

      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {block.cards.map((card, index) => {
          const body = (
            <>
              {card.icon ? (
                <Image
                  src={card.icon.url}
                  alt={card.icon.alt}
                  width={card.icon.width ?? 325}
                  height={card.icon.height ?? 325}
                  className="mx-auto h-32 w-32 object-contain"
                />
              ) : null}
              <h3 className="mt-3 font-heading text-lg font-semibold text-heading">{card.title}</h3>
            </>
          )
          return (
            <li
              key={index}
              className="rounded-card border border-border bg-surface p-6 text-center shadow-card"
            >
              {card.href ? (
                <Link href={localePath(locale, card.href)} className="block">
                  {body}
                </Link>
              ) : (
                body
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
