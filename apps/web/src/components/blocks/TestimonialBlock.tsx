import type { TestimonialBlockDTO } from '@repo/types'
import Image from 'next/image'

export function TestimonialBlock({ block }: { block: TestimonialBlockDTO }) {
  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <figure className="rounded-hero border border-border bg-surface p-8 shadow-card">
        <blockquote className="font-heading text-xl leading-9 text-heading">
          “{block.quote}”
        </blockquote>
        <figcaption className="mt-6 flex items-center gap-3">
          {block.avatar ? (
            <Image
              src={block.avatar.url}
              alt={block.avatar.alt}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover"
            />
          ) : null}
          <div>
            <div className="font-semibold text-heading">{block.author}</div>
            {block.affiliation ? (
              <div className="text-sm text-soft">{block.affiliation}</div>
            ) : null}
          </div>
        </figcaption>
      </figure>
    </section>
  )
}
