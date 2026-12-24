'use client'

import type { Locale } from '@repo/types'
import { useEffect, useState } from 'react'

import { uiStrings } from '@/lib/ui'

export function ContactDialog({
  label,
  heading,
  locale,
  email,
  phone,
}: {
  label: string
  heading: string
  locale: Locale
  email: string | null
  phone: string | null
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const ui = uiStrings(locale)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center rounded-pill bg-accent px-8 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
      >
        {label}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={heading}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-6"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-card bg-surface p-8 shadow-dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="font-heading text-2xl font-bold text-heading">{heading}</h2>
            <ul className="mt-6 space-y-2 text-sm">
              {email ? (
                <li>
                  <a href={`mailto:${email}`} className="text-accent underline">
                    {email}
                  </a>
                </li>
              ) : null}
              {phone ? (
                <li>
                  <a href={`tel:${phone}`} className="text-accent underline">
                    {phone}
                  </a>
                </li>
              ) : null}
            </ul>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-8 inline-flex items-center rounded-pill border border-border px-6 py-2 text-sm font-medium text-heading"
            >
              {ui.close}
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
