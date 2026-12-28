import type { BlockDTO, Locale } from '@repo/types'

import { BlockRenderer, Blocks } from '@/components/blocks'
import { ResearchListBlock } from '@/components/blocks/ResearchListBlock'
import { StatsBlock } from '@/components/blocks/StatsBlock'

import { HomeStage } from './HomeStage'

export function HomeBlocks({ blocks, locale }: { blocks: BlockDTO[]; locale: Locale }) {
  const [hero, second, third] = blocks
  const stats = second?.blockType === 'stats' ? second : null
  const solutions = stats ? third : second

  // Group only the illustrated home sequence. Other CMS layouts keep their authored order.
  if (
    hero?.blockType !== 'hero' ||
    !hero.image ||
    !hero.description ||
    solutions?.blockType !== 'cardGrid' ||
    solutions.layout !== 'orbit' ||
    solutions.cards.length !== 5 ||
    !solutions.cards.every((card) => card.icon)
  ) {
    return <Blocks blocks={blocks} locale={locale} />
  }

  const rest = blocks.slice(stats ? 3 : 2)
  return (
    <>
      <HomeStage hero={hero} solutions={solutions} locale={locale} />
      {stats && <StatsBlock block={stats} featured />}
      {rest.map((block, index) => {
        const next = rest[index + 1]
        const key = `${block.blockType}-${index}`
        // On the homepage the updates feed is reached from the research carousel.
        if (
          block.blockType === 'researchList' &&
          next?.blockType === 'postList' &&
          next.category === 'updates'
        ) {
          return <ResearchListBlock key={key} block={block} locale={locale} updates />
        }
        if (
          block.blockType === 'postList' &&
          block.category === 'updates' &&
          rest[index - 1]?.blockType === 'researchList'
        ) {
          return null
        }
        return <BlockRenderer key={key} block={block} locale={locale} />
      })}
    </>
  )
}
