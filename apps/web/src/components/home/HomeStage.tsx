'use client'

import type { CardGridBlockDTO, HeroBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { desktopMotion, trackScroll, whenMatches } from '@/components/motion/motion'
import { OrbitCards } from '@/components/motion/OrbitCards'
import { localePath } from '@/lib/i18n'

import styles from './HomeStage.module.css'

const clamp = (n: number) => Math.min(1, Math.max(0, n))

type Props = { hero: HeroBlockDTO; solutions: CardGridBlockDTO; locale: Locale }

export function HomeStage({ hero, solutions, locale }: Props) {
  const artworkPath = hero.image?.url.split(/[?#]/)[0]
  const zoneRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const solutionsRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const zone = zoneRef.current
    const actions = actionsRef.current
    const panel = solutionsRef.current
    if (!zone || !actions || !panel) return

    return whenMatches(`${desktopMotion} and (min-height: 40rem)`, () => {
      const offset = parseFloat(getComputedStyle(zone).getPropertyValue('--header-height'))
      zone.dataset.animated = ''
      // Two native scroll distances: separate the layers, then lift the cover.
      const stop = trackScroll(() => {
        const progress = (offset - zone.getBoundingClientRect().top) / window.innerHeight
        const turn = clamp(progress / 0.72)
        const lift = clamp(progress - 1)
        const reveal = clamp((progress - 0.42) / 0.27)
        zone.style.setProperty('--turn', String(turn))
        zone.style.setProperty('--intro', String(1 - clamp(progress / 0.12)))
        zone.style.setProperty('--reveal', String(reveal))
        zone.style.setProperty('--lift', String(lift))
        zone.style.setProperty('--spin', `${clamp((progress - 1.8) / 1.2) * 36}deg`)
        actions.inert = reveal < 0.85 || lift > 0.65
        panel.inert = lift < 0.65
      })
      return () => {
        stop()
        delete zone.dataset.animated
        actions.inert = panel.inert = false
        for (const key of ['turn', 'intro', 'reveal', 'lift', 'spin']) {
          zone.style.removeProperty('--' + key)
        }
      }
    })
  }, [])

  return (
    <div ref={zoneRef} className={styles.zone}>
      <div className={styles.stage}>
        <section className={styles.cover}>
          <div className={styles.hero}>
            <div className={styles.scene}>
              {hero.image && (
                <Image
                  src={hero.image.url}
                  alt={hero.image.alt}
                  fill
                  sizes="100vw"
                  priority
                  className="object-cover"
                />
              )}
            </div>
            {/* The wireframe is registered to the original artwork only. */}
            {artworkPath?.endsWith('/49BFCE23887B7DA364CE57149A2EB9F7.png') && (
              <div className={styles.wire} aria-hidden="true" />
            )}
            <div className={styles.intro}>
              {hero.label && <p className={styles.label}>{hero.label}</p>}
              <h1>{hero.heading}</h1>
              {hero.subheading && <p className={styles.summary}>{hero.subheading}</p>}
            </div>
            <div className={styles.details}>
              <div className={styles.title} aria-hidden="true">
                {hero.heading}
              </div>
              <p>{hero.description || hero.subheading}</p>
              <div ref={actionsRef} className={styles.actions}>
                {hero.primaryCta && (
                  <Link
                    href={localePath(locale, hero.primaryCta.href)}
                    className="secondary-button"
                  >
                    {hero.primaryCta.label} →
                  </Link>
                )}
                {hero.secondaryCta && (
                  <Link
                    href={localePath(locale, hero.secondaryCta.href)}
                    className="primary-button"
                  >
                    {hero.secondaryCta.label} →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
        <section ref={solutionsRef} className={styles.solutions}>
          <h2 className="section-title">{solutions.heading || solutions.label}</h2>
          {solutions.description && <p className="section-description">{solutions.description}</p>}
          <OrbitCards block={solutions} locale={locale} showcase />
        </section>
      </div>
    </div>
  )
}
