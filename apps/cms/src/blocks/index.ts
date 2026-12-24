import { CardGridBlock } from './CardGridBlock'
import { ContactFormBlock } from './ContactFormBlock'
import { CtaBannerBlock } from './CtaBannerBlock'
import { Hero } from './Hero'
import { MediaBlock } from './MediaBlock'
import { PostListBlock } from './PostListBlock'
import { ResearchListBlock } from './ResearchListBlock'
import { RichTextSection } from './RichTextSection'
import { StatsBlock } from './StatsBlock'
import { TestimonialBlock } from './TestimonialBlock'
import { VideoBlock } from './VideoBlock'

/**
 * The block vocabulary shared by Pages and Posts. Blocks are stored per
 * language (content_zh / content_en), so their text fields are plain strings.
 */
export const contentBlocks = [
  Hero,
  RichTextSection,
  MediaBlock,
  VideoBlock,
  CardGridBlock,
  ResearchListBlock,
  StatsBlock,
  TestimonialBlock,
  CtaBannerBlock,
  ContactFormBlock,
  PostListBlock,
]
