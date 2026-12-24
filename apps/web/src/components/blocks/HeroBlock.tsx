import type { HeroBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { localePath } from '@/lib/i18n'

export function HeroBlock({ block, locale }: { block: HeroBlockDTO; locale: Locale }) {
  const hasActions = Boolean(block.primaryCta || block.secondaryCta)

  return (
    <section className="px-4 pt-4 sm:px-6">
      <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-hero bg-gradient-to-br from-[#f0edff] via-white to-[#f8f5ff]">
        <div className="grid items-center gap-10 px-6 py-14 sm:px-12 lg:grid-cols-2 lg:py-20">
          <div>
            {block.label ? (
              <p className="text-sm font-semibold tracking-[0.18em] text-accent-strong">
                {block.label}
              </p>
            ) : null}
            <h1 className="mt-5 font-heading text-5xl font-bold tracking-tight text-heading sm:text-6xl lg:text-[88px] lg:leading-[1.05]">
              {block.heading}
            </h1>
            {block.subheading ? (
              <p className="mt-6 max-w-lg text-lg leading-8 text-muted">{block.subheading}</p>
            ) : null}
            {block.description ? (
              <p className="mt-4 max-w-lg text-base leading-7 text-muted">{block.description}</p>
            ) : null}

            {hasActions ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {block.primaryCta ? (
                  <Link
                    href={localePath(locale, block.primaryCta.href)}
                    className="inline-flex items-center rounded-pill bg-gradient-to-r from-accent-strong to-accent px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
                  >
                    {block.primaryCta.label} →
                  </Link>
                ) : null}
                {block.secondaryCta ? (
                  <Link
                    href={localePath(locale, block.secondaryCta.href)}
                    className="inline-flex items-center rounded-pill border border-accent/40 bg-white/70 px-6 py-3 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
                  >
                    {block.secondaryCta.label} →
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>

          {block.image ? (
            <div className="relative">
              <Image
                src={block.image.url}
                alt={block.image.alt}
                width={block.image.width ?? 1200}
                height={block.image.height ?? 800}
                priority
                className="h-auto w-full rounded-card object-contain"
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
