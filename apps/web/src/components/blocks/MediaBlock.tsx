import type { MediaBlockDTO } from '@repo/types'
import Image from 'next/image'

export function MediaBlock({ block }: { block: MediaBlockDTO }) {
  if (!block.media) {
    return null
  }

  return (
    <figure className="mx-auto max-w-3xl px-6 py-10">
      <Image
        src={block.media.url}
        alt={block.media.alt}
        width={block.media.width ?? 1200}
        height={block.media.height ?? 800}
        className="h-auto w-full rounded-xl"
      />
      {block.caption ? (
        <figcaption className="mt-3 text-center text-sm text-zinc-500">{block.caption}</figcaption>
      ) : null}
    </figure>
  )
}
