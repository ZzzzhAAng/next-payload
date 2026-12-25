'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

type RevealProps = {
  children: ReactNode
  className?: string
  /** transition delay in ms (stagger) */
  delay?: number
}

/**
 * Fades/slides its children in when they first enter the viewport.
 *
 * Server HTML is fully visible (no hidden-by-CSS content for crawlers / no-JS
 * users). After hydration, elements that are below the fold are briefly armed
 * and then revealed by an IntersectionObserver. `prefers-reduced-motion` is
 * respected.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [armed, setArmed] = useState(false)
  const [shown, setShown] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Already on screen (first viewport): don't animate, keep it visible.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return

    setArmed(true)
    setShown(false)

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )

    observer.observe(el)

    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={className}
      style={
        armed
          ? {
              opacity: shown ? 1 : 0,
              transform: shown ? 'translateY(0)' : 'translateY(24px)',
              transition:
                'opacity .7s cubic-bezier(.2,.8,.2,1), transform .7s cubic-bezier(.2,.8,.2,1)',
              transitionDelay: `${delay}ms`,
            }
          : undefined
      }
    >
      {children}
    </div>
  )
}
