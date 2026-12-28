'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import { motionAllowed, whenMatches } from './motion'

type RevealProps = {
  children: ReactNode
  className?: string
  /** transition delay in ms (stagger) */
  delay?: number
}

/** Only arm off-screen content. A change to reduced motion immediately reveals it. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.IntersectionObserver) return

    return whenMatches(motionAllowed, () => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return

      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer.disconnect()
          const timing = `.7s cubic-bezier(.2,.8,.2,1) ${delay}ms`
          el.style.transition = `opacity ${timing}, transform ${timing}`
          el.style.opacity = ''
          el.style.transform = ''
        },
        { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
      )

      el.style.opacity = '0'
      el.style.transform = 'translateY(24px)'
      observer.observe(el)

      return () => {
        observer.takeRecords()
        observer.disconnect()
        el.style.transition = ''
        el.style.opacity = ''
        el.style.transform = ''
      }
    })
  }, [delay])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
