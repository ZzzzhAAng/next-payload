import type { BlockDTO } from '@repo/types'

import { HeroBlock } from './HeroBlock'
import { MediaBlock } from './MediaBlock'
import { RichTextSectionBlock } from './RichTextSectionBlock'

export function BlockRenderer({ block }: { block: BlockDTO }) {
  switch (block.blockType) {
    case 'hero':
      return <HeroBlock block={block} />
    case 'richTextSection':
      return <RichTextSectionBlock block={block} />
    case 'mediaBlock':
      return <MediaBlock block={block} />
    // Block renderers for the new content model land in stage 3 (see PLAN.md).
    case 'video':
    case 'cardGrid':
    case 'stats':
    case 'testimonial':
    case 'ctaBanner':
    case 'contactForm':
    case 'postList':
      return null
    default: {
      const exhaustiveCheck: never = block
      void exhaustiveCheck
      return null
    }
  }
}

export function Blocks({ blocks }: { blocks: BlockDTO[] }) {
  return (
    <>
      {blocks.map((block, index) => (
        <BlockRenderer key={`${block.blockType}-${index}`} block={block} />
      ))}
    </>
  )
}
