import type { Language } from '@repo/types/page'
import type { BlockDTO } from '@repo/types'
import { postsPath } from '@repo/types/page'
import Image from 'next/image'
import { ArticleCards } from '../Articles'
import { getPosts } from '@/lib/api'
import { ContactForm } from './ContactForm'

type SiteBlock = Exclude<BlockDTO, { blockType: 'hero' | 'mediaBlock' | 'richTextSection' }>

async function Feed({
  block,
  lang,
}: {
  lang: Language
  block: Extract<SiteBlock, { blockType: 'postList' }>
}) {
  const list = await getPosts(lang, block.category?.slug, 1, block.limit)
  return (
    <>
      <ArticleCards lang={lang} posts={list?.docs ?? []} />
      <a
        href={postsPath(block.category?.slug, lang)}
        className="mt-6 inline-block font-medium text-teal-800 hover:underline"
      >
        {lang === 'en' ? 'See all articles' : '查看全部文章'} →
      </a>
    </>
  )
}

function SectionBody({
  block,
  lang,
}: {
  lang: Language
  block: Exclude<SiteBlock, { blockType: 'callToAction' }>
}) {
  switch (block.blockType) {
    case 'video':
      return block.src ? (
        <video
          className="max-h-[70vh] w-full rounded-xl bg-black"
          aria-label={block.heading}
          controls
          playsInline
          preload="metadata"
          src={block.src}
          poster={block.poster?.url}
        />
      ) : null
    case 'stats':
      return (
        <dl className="grid gap-8 border-y border-zinc-200 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {block.items.map((item, index) => (
            <div key={index} className="flex flex-col-reverse gap-2">
              <dt className="text-sm text-zinc-600">{item.label}</dt>
              <dd className="text-4xl font-medium tracking-tight text-teal-900">{item.value}</dd>
            </div>
          ))}
        </dl>
      )
    case 'cardGrid':
      return (
        <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {block.cards.map((card, index) => (
            <li
              key={index}
              className="relative overflow-hidden rounded-xl border border-zinc-200 bg-white"
            >
              {card.image && (
                <Image
                  src={card.image.url}
                  alt={card.image.alt}
                  width={card.image.width ?? 800}
                  height={card.image.height ?? 480}
                  className="aspect-[5/3] w-full object-cover"
                />
              )}
              <div className="p-6">
                <h3 className="text-xl font-semibold">
                  {card.href ? (
                    <a
                      href={card.href}
                      className="hover:text-teal-800 after:absolute after:inset-0"
                    >
                      {card.title} <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    card.title
                  )}
                </h3>
                {card.description && (
                  <p className="mt-3 leading-7 text-zinc-600">{card.description}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )
    case 'postList':
      return <Feed lang={lang} block={block} />
    case 'contactForm':
      return <ContactForm lang={lang} recipient={block.recipient} />
    case 'faq':
      return (
        <div className="divide-y divide-zinc-200 border-y border-zinc-200">
          {block.items.map(({ question, answer }, index) => (
            <details key={index} className="group py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-6 text-lg font-medium">
                {question}
                <span aria-hidden="true" className="text-2xl font-light group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-4 max-w-3xl leading-7 whitespace-pre-line text-zinc-600">{answer}</p>
            </details>
          ))}
        </div>
      )
  }
}

export function SiteSection({ block, lang }: { lang: Language; block: SiteBlock }) {
  if (block.blockType === 'callToAction')
    return (
      <section className="my-8 bg-teal-950 text-white">
        <div className="site-width flex flex-wrap items-center justify-between gap-8 py-14">
          <div>
            <h2 className="text-3xl font-semibold">{block.heading}</h2>
            {block.description && (
              <p className="mt-3 max-w-2xl text-teal-50">{block.description}</p>
            )}
          </div>
          {block.link.href && (
            <a
              href={block.link.href}
              className="rounded-lg bg-white px-5 py-3 font-medium text-teal-950 hover:bg-teal-50"
            >
              {block.link.label} →
            </a>
          )}
        </div>
      </section>
    )
  return (
    <section className="site-width py-10 sm:py-14">
      <h2 className="mb-7 text-2xl font-semibold tracking-tight sm:text-3xl">{block.heading}</h2>
      <SectionBody lang={lang} block={block} />
    </section>
  )
}
