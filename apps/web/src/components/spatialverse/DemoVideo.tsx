'use client'

import { useEffect, useRef } from 'react'

import { motionAllowed, whenMatches } from '@/components/motion/motion'

/** Only play the visible preview. A poster also works without JS or motion. */
export function DemoVideo({ name, active = true }: { name: string; active?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !active || !window.IntersectionObserver) return
    return whenMatches(motionAllowed, () => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= 0.25) void el.play().catch(() => {})
          else el.pause()
        },
        { threshold: [0, 0.25] },
      )
      observer.observe(el)
      return () => {
        observer.disconnect()
        el.pause()
      }
    })
  }, [active, name])

  return (
    <video
      ref={ref}
      aria-hidden="true"
      src={`/demos/${name}.webm`}
      poster={`/demos/${name}.jpg`}
      preload="none"
      playsInline
      loop
      muted
      className="absolute inset-0 size-full object-cover"
    />
  )
}
