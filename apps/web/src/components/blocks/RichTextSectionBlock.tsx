import type { RichTextSectionBlockDTO } from '@repo/types'

export function RichTextSectionBlock({ block }: { block: RichTextSectionBlockDTO }) {
  return (
    <section className="mx-auto max-w-3xl px-6 py-10">
      <div
        className="text-base leading-7 text-zinc-700 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-zinc-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-zinc-900 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_li]:my-1 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6"
        dangerouslySetInnerHTML={{ __html: block.html }}
      />
    </section>
  )
}
