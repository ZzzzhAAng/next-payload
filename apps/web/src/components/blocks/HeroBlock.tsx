'use client'

import type { HeroBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { localePath } from '@/lib/i18n'

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const easeOutCubic = (value: number) => 1 - Math.pow(1 - value, 3)

/**
 * Hero with the original site's scroll sequence: a 200vh sticky stage. As the
 * page scrolls the visual tilts in 3D and shrinks, the intro fades out and a
 * second text block (description + CTAs) fades in.
 *
 * Server HTML keeps all text visible for crawlers; mobile (<768px) and
 * prefers-reduced-motion use the static layout with no transforms.
 */
export function HeroBlock({ block, locale }: { block: HeroBlockDTO; locale: Locale }) {
  const zoneRef = useRef<HTMLElement>(null)
  const visualRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const revealRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(max-width: 767px)').matches) return

    const zone = zoneRef.current
    if (!zone) return

    let raf = 0

    const update = () => {
      raf = 0

      const rect = zone.getBoundingClientRect()
      const total = rect.height - window.innerHeight

      if (total <= 0) return

      const p = clamp(-rect.top / total)
      const shrink = easeOutCubic(clamp((p - 0.05) / 0.45))

      if (visualRef.current) {
        visualRef.current.style.transform = `perspective(1800px) translateX(${(-50 * shrink).toFixed(2)}px) rotateX(${(4 * shrink).toFixed(2)}deg) rotateY(${(-35 * shrink).toFixed(2)}deg) scale(${(1 - 0.25 * shrink).toFixed(3)})`
      }

      if (introRef.current) {
        introRef.current.style.opacity = String(1 - clamp((p - 0.02) / 0.3))
        introRef.current.style.transform = `translateY(${(-18 * shrink).toFixed(2)}px)`
      }

      if (revealRef.current) {
        const r = clamp((p - 0.3) / 0.3)
        revealRef.current.style.opacity = String(r)
        revealRef.current.style.transform = `translateY(${((1 - r) * 18).toFixed(2)}px)`
        revealRef.current.style.pointerEvents = r > 0.4 ? 'auto' : 'none'
      }
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', update)
    update()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', update)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const hasActions = Boolean(block.primaryCta || block.secondaryCta)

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
    <section ref={zoneRef} className="relative h-[200vh] max-md:h-auto">
      <div className="sticky top-0 flex h-screen items-center pt-[76px] max-md:static max-md:h-auto max-md:pt-0">
        <div className="w-full px-4 sm:px-6">
          <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-hero bg-gradient-to-br from-[#f0edff] via-white to-[#f8f5ff]">
            <div className="grid items-center gap-10 px-6 py-14 sm:px-12 lg:grid-cols-2 lg:py-20">
              <div className="relative min-h-[280px]">
                <div ref={introRef} className="will-change-transform">
                  {block.label ? (
                    <p className="text-sm font-semibold tracking-[0.18em] text-accent-strong">
                      {block.label}
                    </p>
                  ) : null}
                  <h1 className="mt-5 font-heading text-5xl font-bold tracking-tight text-heading sm:text-6xl lg:text-[88px] lg:leading-[1.05]">
                    {block.heading}
                  </h1>
                  {block.subheading ? (
                    <p className="mt-6 max-w-lg text-lg leading-8 text-muted">
                      {block.subheading}
                    </p>
                  ) : null}
                </div>

                <div
                  ref={revealRef}
                  className="hero-reveal pointer-events-none absolute inset-0 flex flex-col justify-center opacity-0"
                >
                  <h2 className="font-heading text-5xl font-bold tracking-tight text-heading sm:text-6xl lg:text-[88px] lg:leading-[1.05]">
                    {block.heading}
                  </h2>
                  {block.description ? (
                    <p className="mt-4 max-w-lg text-base leading-7 text-muted">
                      {block.description}
                    </p>
                  ) : null}
                  {actions}
                </div>
              </div>

              <div ref={visualRef} className="will-change-transform">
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
