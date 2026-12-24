import type { VideoBlockDTO } from '@repo/types'

export function VideoBlock({ block }: { block: VideoBlockDTO }) {
  if (!block.src) {
    return null
  }

  return (
    <figure className="mx-auto max-w-3xl px-6 py-10">
      <div className="aspect-video overflow-hidden rounded-card bg-black">
        {block.mode === 'embed' ? (
          <iframe
            src={block.src}
            title={block.caption ?? 'Video'}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            className="h-full w-full"
            controls
            preload="metadata"
            poster={block.poster?.url}
            src={block.src}
          />
        )}
      </div>
      {block.caption ? (
        <figcaption className="mt-3 text-center text-sm text-soft">{block.caption}</figcaption>
      ) : null}
    </figure>
  )
}
