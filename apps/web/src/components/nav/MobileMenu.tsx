'use client'

import type { ReactNode } from 'react'

export function MobileMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details
      className="group ml-auto lg:hidden"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.currentTarget.querySelector('dialog[open]')) {
          event.currentTarget.open = false
        }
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
