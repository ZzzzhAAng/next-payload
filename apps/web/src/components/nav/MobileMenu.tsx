'use client'

import type { ReactNode } from 'react'

export function MobileMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details
      className="group ml-auto lg:hidden"
      onToggle={(event) => {
        if (!event.currentTarget.open) {
          event.currentTarget.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((menu) => {
            menu.open = false
          })
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.currentTarget.querySelector('dialog[open]')) return
        if (!(event.target instanceof Element)) return
        const menu = event.target.closest<HTMLDetailsElement>('details[open]')
        if (!menu) return
        menu.open = false
        menu.querySelector('summary')?.focus()
      }}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('nav a, a[hreflang]')) {
          event.currentTarget.open = false
        }
      }}
    >
      <summary
        aria-label={label}
        className="flex size-10 cursor-pointer list-none flex-col items-center justify-center gap-1"
      >
        <span className="h-0.5 w-5 bg-current group-open:translate-y-1.5 group-open:rotate-45" />
        <span className="h-0.5 w-5 bg-current group-open:invisible" />
        <span className="h-0.5 w-5 bg-current group-open:-translate-y-1.5 group-open:-rotate-45" />
      </summary>
      <div className="absolute inset-x-0 top-full h-[calc(100dvh-var(--header-height))] overflow-y-auto overscroll-contain bg-surface">
        {children}
      </div>
    </details>
  )
}
