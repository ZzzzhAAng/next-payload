import type { CtaBannerBlockDTO, Locale } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { localePath } from '@/lib/i18n'

export function CtaBannerBlock({
  block,
  locale,
}: {
  block: CtaBannerBlockDTO
  locale: Locale
}) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="relative overflow-hidden rounded-hero bg-accent px-8 py-16 text-center text-white">
        {block.backgroundImage ? (
          <Image
            src={block.backgroundImage.url}
            alt={block.backgroundImage.alt}
            fill
            sizes="100vw"
            className="object-cover opacity-30"
          />
        ) : null}
        <div className="relative z-10">
          <h2 className="font-heading text-3xl font-bold sm:text-4xl">{block.heading}</h2>
          {block.subheading ? (
            <p className="mx-auto mt-4 max-w-2xl text-lg opacity-90">{block.subheading}</p>
          ) : null}
          <Link
            href={localePath(locale, block.buttonHref)}
            className="mt-8 inline-flex items-center rounded-pill bg-white px-8 py-3 text-sm font-semibold text-accent transition-transform hover:-translate-y-0.5"
          >
            {block.buttonLabel}
          </Link>
        </div>
      </div>
    </section>
  )
}
