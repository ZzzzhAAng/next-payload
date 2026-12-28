'use client'

import { useEffect, useRef } from 'react'

import { motionAllowed, whenMatches } from './motion'

/** Accept one unambiguous number and a suffix. Keep the original precision and grouping. */
function parseStat(value: string) {
  const match = /^(0|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d*)(?:\.(\d{1,6}))?([^\d.,]*)$/.exec(value)
  if (!match) return null

  const [, whole, fraction = '', suffix] = match
  const units = Number(whole.replaceAll(',', '') + fraction)
  if (!Number.isSafeInteger(units) || units === 0) return null

  const format = new Intl.NumberFormat('en-US', {
    useGrouping: whole.includes(','),
    minimumFractionDigits: fraction.length,
    maximumFractionDigits: fraction.length,
  })
  const scale = 10 ** fraction.length
  return (progress: number) => format.format(Math.round(units * progress) / scale) + suffix
}

/** Only intermediate frames replace the server-rendered CMS value. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.textContent = value

    const frameText = parseStat(value)
    if (!frameText || !window.IntersectionObserver) return

    return whenMatches(motionAllowed, () => {
      let frame = 0
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer.disconnect()
          const start = performance.now()
          const tick = (now: number) => {
            const progress = Math.max(0, (now - start) / 1100)
            if (progress >= 1) {
              el.textContent = value
              return
            }
            el.textContent = frameText(1 - (1 - progress) ** 3)
            frame = requestAnimationFrame(tick)
          }
          frame = requestAnimationFrame(tick)
        },
        { threshold: 0.4 },
      )

      observer.observe(el)
      return () => {
        observer.takeRecords()
        observer.disconnect()
        cancelAnimationFrame(frame)
        el.textContent = value
      }
    })
  }, [value])

  return <span ref={ref}>{value}</span>
}
