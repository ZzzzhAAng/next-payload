export const motionAllowed = '(prefers-reduced-motion: no-preference)'
export const desktopMotion = `(min-width: 64rem) and ${motionAllowed}`

/** Install the effect only while its media query matches, including live changes. */
export function whenMatches(query: string, start: () => (() => void) | undefined) {
  if (!window.matchMedia || !window.requestAnimationFrame) return
  const media = window.matchMedia(query)
  let stop: (() => void) | undefined
  const sync = () => {
    stop?.()
    stop = media.matches ? start() : undefined
  }

  sync()
  media.addEventListener('change', sync)
  return () => {
    media.removeEventListener('change', sync)
    stop?.()
  }
}

/** Paint once before enabling the layout. Return true to continue easing. */
export function trackScroll(update: () => boolean | void) {
  let frame = 0
  const paint = () => {
    frame = 0
    if (update()) schedule()
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint)
  }

  paint()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  return () => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    cancelAnimationFrame(frame)
  }
}
