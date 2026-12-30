import type { Language } from '@repo/types/page'
import type { BlockDTO } from '@repo/types'

import { HeroBlock } from './HeroBlock'
import { SiteSection } from './SiteBlocks'
import { MediaBlock } from './MediaBlock'
import { RichTextSectionBlock } from './RichTextSectionBlock'

export function BlockRenderer({ block, lang }: { lang: Language; block: BlockDTO }) {
  switch (block.blockType) {
    case 'hero':
      return <HeroBlock block={block} />
    case 'richTextSection':
      return <RichTextSectionBlock block={block} />
    case 'mediaBlock':
      return <MediaBlock block={block} />
    case 'video':
    case 'cardGrid':
    case 'stats':
    case 'callToAction':
    case 'postList':
    case 'contactForm':
    case 'faq':
      return <SiteSection lang={lang} block={block} />
    default: {
      const exhaustiveCheck: never = block
      void exhaustiveCheck
      return null
    }
  }
}

export function Blocks({ blocks, lang }: { lang: Language; blocks: BlockDTO[] }) {
  return (
    <>
      {blocks.map((block, index) => (
        <BlockRenderer lang={lang} key={`${block.blockType}-${index}`} block={block} />
      ))}
    </>
  )
}
