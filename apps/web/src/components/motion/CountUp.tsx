'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Counts a statistic up ("480M+" → 0 → 480M+) the first time it scrolls into
 * view. Server HTML keeps the final value so pages remain readable without JS
 * and for crawlers; prefers-reduced-motion shows the final value immediately.
 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [text, setText] = useState(value)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const match = /^([\d.,]+)(.*)$/.exec(value)
    if (!match) return

    const target = Number.parseInt(match[1].replace(/,/g, ''), 10)
    const suffix = match[2]
    if (!Number.isFinite(target)) return

    let raf = 0
    let started = false

    const run = () => {
      const start = performance.now()
      const duration = 1100

      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        setText(`${Math.round(target * eased)}${suffix}`)
        if (progress < 1) {
          raf = requestAnimationFrame(tick)
        }
      }

      raf = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !started) {
          started = true
          run()
          observer.disconnect()
        }
      },
      { threshold: 0.4 },
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [value])

  return <span ref={ref}>{text}</span>
}
