import type { BlockDTO, Locale } from '@repo/types'

import { CardGridBlock } from './CardGridBlock'
import { ContactFormBlock } from './ContactFormBlock'
import { CtaBannerBlock } from './CtaBannerBlock'
import { HeroBlock } from './HeroBlock'
import { MediaBlock } from './MediaBlock'
import { PostListBlock } from './PostListBlock'
import { ResearchListBlock } from './ResearchListBlock'
import { RichTextSectionBlock } from './RichTextSectionBlock'
import { StatsBlock } from './StatsBlock'
import { TestimonialBlock } from './TestimonialBlock'
import { VideoBlock } from './VideoBlock'

export function BlockRenderer({ block, locale }: { block: BlockDTO; locale: Locale }) {
  switch (block.blockType) {
    case 'hero':
      return <HeroBlock block={block} locale={locale} />
    case 'richTextSection':
      return <RichTextSectionBlock block={block} />
    case 'mediaBlock':
      return <MediaBlock block={block} />
    case 'video':
      return <VideoBlock block={block} />
    case 'cardGrid':
      return <CardGridBlock block={block} locale={locale} />
    case 'researchList':
      return <ResearchListBlock block={block} locale={locale} />
    case 'stats':
      return <StatsBlock block={block} />
    case 'testimonial':
      return <TestimonialBlock block={block} />
    case 'ctaBanner':
      return <CtaBannerBlock block={block} locale={locale} />
    case 'contactForm':
      return <ContactFormBlock block={block} locale={locale} />
    case 'postList':
      return <PostListBlock block={block} locale={locale} />
    default: {
      const exhaustiveCheck: never = block
      void exhaustiveCheck
      return null
    }
  }
}

export function Blocks({ blocks, locale }: { blocks: BlockDTO[]; locale: Locale }) {
  return (
    <>
      {blocks.map((block, index) => (
        <BlockRenderer key={`${block.blockType}-${index}`} block={block} locale={locale} />
      ))}
    </>
  )
}
