'use client'

import type { Locale, ResearchListBlockDTO } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { Reveal } from '@/components/motion/Reveal'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import styles from './ResearchListBlock.module.css'

export function ResearchListBlock({
  block,
  locale,
  updates = false,
}: {
  block: ResearchListBlockDTO
  locale: Locale
  updates?: boolean
}) {
  const ui = uiStrings(locale)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track || !updates) return
    track.scrollLeft = (track.scrollWidth - track.clientWidth) / 2
  }, [updates, block.items])

  function move(direction: 1 | -1) {
    const track = trackRef.current
    if (!track || !track.children[1]) return
    const step =
      track.children[1].getBoundingClientRect().x - track.children[0].getBoundingClientRect().x
    const end = track.scrollWidth - track.clientWidth
    const next = track.scrollLeft + direction * step
    const left = next < -1 ? end : next > end + 1 ? 0 : next
    track.scrollTo({
      left,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <section className={styles.research}>
      <Reveal>
        {block.label && (
          <p className="mb-5 text-[15px] font-semibold tracking-[0.08em] text-accent-strong">
            {block.label}
          </p>
        )}
        <h2 className="section-title">
          {block.linkHref ? (
            <Link href={localePath(locale, block.linkHref)}>{block.heading}</Link>
          ) : (
            block.heading
          )}
        </h2>
        {block.description && <p className="section-description">{block.description}</p>}
      </Reveal>
      <Reveal className={styles.carousel} delay={100}>
        <div ref={trackRef} className={styles.track}>
          {block.items.map((item, index) => (
            <article key={index} className={styles.paper}>
              <div className="flex items-center justify-between gap-2 text-xs text-accent-deep">
                <span className="font-bold tracking-[0.16em]">
                  {item.href && `${ui.learnMore} →`}
                </span>
                <span className="rounded-md bg-indigo-50 px-3.5 py-2">
                  {[item.year, item.venue].filter(Boolean).join(' ')}
                </span>
              </div>
              {item.image && (
                <Image
                  src={item.image.url}
                  alt={item.image.alt}
                  width={item.image.width ?? 600}
                  height={item.image.height ?? 400}
                  sizes="(max-width: 767px) 88vw, 43vw"
                  className="h-[150px] w-full object-contain"
                />
              )}
              <h3 className="line-clamp-3 text-xl leading-[1.3] font-bold tracking-[-0.02em] text-heading">
                {item.href ? (
                  <Link
                    href={localePath(locale, item.href)}
                    className="after:absolute after:inset-0 hover:text-accent"
                  >
                    {item.title}
                  </Link>
                ) : (
                  item.title
                )}
              </h3>
            </article>
          ))}
        </div>
        {block.items.length > 1 && (
          <>
            <button type="button" aria-label={ui.previousPage} onClick={() => move(-1)}>
              ‹
            </button>
            <button type="button" aria-label={ui.nextPage} onClick={() => move(1)}>
              ›
            </button>
          </>
        )}
      </Reveal>
      {updates ? (
        <Link className="secondary-button text-[13px]" href={localePath(locale, '/updates')}>
          {locale === 'zh' ? '查看全部动态' : 'View all updates'}
        </Link>
      ) : block.linkLabel && block.linkHref ? (
        <Link className="secondary-button text-[13px]" href={localePath(locale, block.linkHref)}>
          {block.linkLabel}
        </Link>
      ) : null}
    </section>
  )
}
