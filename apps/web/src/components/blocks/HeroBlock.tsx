'use client'

import type { HeroBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { desktopMotion, trackScroll, whenMatches } from '@/components/motion/motion'
import { localePath } from '@/lib/i18n'

import styles from './HeroBlock.module.css'

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const easeOutCubic = (value: number) => 1 - Math.pow(1 - value, 3)

const headingClass =
  'font-heading text-5xl font-bold tracking-tight text-heading wrap-anywhere sm:text-6xl lg:text-[clamp(3.5rem,6vw,5.5rem)] lg:leading-[1.05]'

/** A static hero shows both panels together. Avoid repeating the opening sentence. */
function repeatsSummary({ subheading, description }: HeroBlockDTO) {
  const summary = subheading?.trim().replace(/[。.]+$/, '')
  const details = description?.trim()
  if (!summary || !details?.startsWith(summary)) return false
  return /^[，,。.;；:：]|^$/.test(details.slice(summary.length))
}

/** The static layout contains the full copy and actions. Only a two-panel hero needs a stage. */
export function HeroBlock({ block, locale }: { block: HeroBlockDTO; locale: Locale }) {
  const zoneRef = useRef<HTMLElement>(null)
  const visualRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const revealRef = useRef<HTMLDivElement>(null)

  const hasActions = Boolean(block.primaryCta || block.secondaryCta)
  const hasReveal = Boolean(block.description || hasActions)

  useEffect(() => {
    const zone = zoneRef.current
    const visual = visualRef.current
    const intro = introRef.current
    const reveal = revealRef.current
    if (!zone || !visual || !intro || !reveal) return

    return whenMatches(desktopMotion, () => {
      const stop = trackScroll(() => {
        // The 200vh stage travels one viewport. Compute before switching layouts.
        if (!zone.clientWidth || !window.innerHeight) return
        const p = clamp(-zone.getBoundingClientRect().top / window.innerHeight)
        const shrink = easeOutCubic(clamp((p - 0.05) / 0.45))
        const r = clamp((p - 0.3) / 0.3)

        visual.style.transform = `perspective(1800px) translateX(${(-50 * shrink).toFixed(2)}px) rotateX(${(4 * shrink).toFixed(2)}deg) rotateY(${(-35 * shrink).toFixed(2)}deg) scale(${(1 - 0.25 * shrink).toFixed(3)})`
        intro.style.opacity = String(1 - clamp((p - 0.02) / 0.3))
        intro.style.transform = `translateY(${(-18 * shrink).toFixed(2)}px)`
        reveal.style.opacity = String(r)
        reveal.style.transform = `translateY(${((1 - r) * 18).toFixed(2)}px)`
        reveal.inert = r <= 0.4
        if (!zone.hasAttribute('data-animated')) zone.dataset.animated = ''
      })

      return () => {
        stop()
        delete zone.dataset.animated
        visual.style.transform = ''
        intro.style.opacity = ''
        intro.style.transform = ''
        reveal.style.opacity = ''
        reveal.style.transform = ''
        reveal.inert = false
      }
    })
  }, [hasReveal])

  const actions = hasActions ? (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      {block.primaryCta ? (
        <Link
          href={localePath(locale, block.primaryCta.href)}
          className="inline-flex items-center rounded-pill bg-gradient-to-r from-accent-strong to-accent px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
        >
          {block.primaryCta.label} →
        </Link>
      ) : null}
      {block.secondaryCta ? (
        <Link
          href={localePath(locale, block.secondaryCta.href)}
          className="inline-flex items-center rounded-pill border border-accent/40 bg-white/70 px-6 py-3 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
        >
          {block.secondaryCta.label} →
        </Link>
      ) : null}
    </div>
  ) : null

  return (
    <section ref={zoneRef} className={styles.hero}>
      <div className={`${styles.stage} flex items-center`}>
        <div className="w-full px-4 sm:px-6">
          <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-hero bg-gradient-to-br from-[#f0edff] via-white to-[#f8f5ff]">
            <div
              className={`grid items-center gap-10 px-6 py-14 sm:px-12 lg:py-20 ${block.image ? 'lg:grid-cols-2' : ''}`}
            >
              <div className={`${styles.copy} min-w-0`}>
                <div ref={introRef}>
                  {block.label ? (
                    <p className="text-sm font-semibold tracking-[0.18em] text-accent-strong">
                      {block.label}
                    </p>
                  ) : null}
                  <h1 className={`mt-5 ${headingClass}`}>{block.heading}</h1>
                  {block.subheading ? (
                    <p
                      className={`mt-6 max-w-lg text-lg leading-8 text-muted ${repeatsSummary(block) ? styles.repeatedSummary : ''}`}
                    >
                      {block.subheading}
                    </p>
                  ) : null}
                </div>

                {hasReveal ? (
                  <div ref={revealRef}>
                    <div aria-hidden="true" className={`${styles.repeatHeading} ${headingClass}`}>
                      {block.heading}
                    </div>
                    {block.description ? (
                      <p className="mt-4 max-w-lg text-base leading-7 text-muted">
                        {block.description}
                      </p>
                    ) : null}
                    {actions}
                  </div>
                ) : null}
              </div>

              <div ref={visualRef} className="min-w-0 empty:hidden">
                {block.image ? (
                  <Image
                    src={block.image.url}
                    alt={block.image.alt}
                    width={block.image.width ?? 1200}
                    height={block.image.height ?? 800}
                    priority
                    className="h-auto w-full rounded-card object-contain"
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
