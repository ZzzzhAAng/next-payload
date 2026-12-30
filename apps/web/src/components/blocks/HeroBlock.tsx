import type { HeroBlockDTO } from '@repo/types'
import Image from 'next/image'

export function HeroBlock({ block }: { block: HeroBlockDTO }) {
  return (
    <section className="border-b border-zinc-200 bg-white">
      <div
        className={`site-width grid gap-10 py-16 md:items-center ${block.image ? 'md:grid-cols-2' : ''}`}
      >
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
            {block.heading}
          </h1>
          {block.subheading ? (
            <p className="mt-4 text-lg leading-8 text-zinc-600">{block.subheading}</p>
          ) : null}
        </div>
        {block.image ? (
          <Image
            src={block.image.url}
            alt={block.image.alt}
            width={block.image.width ?? 1200}
            height={block.image.height ?? 800}
            className="h-auto w-full rounded-xl object-cover"
          />
        ) : null}
      </div>
    </section>
  )
}
