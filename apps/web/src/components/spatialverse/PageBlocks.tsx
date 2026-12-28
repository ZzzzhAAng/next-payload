import type { BlockDTO, Locale } from '@repo/types'

import { Blocks } from '@/components/blocks'
import {
  aboutPath,
  datasetsPath,
  researchPath,
  solutionsPath,
} from '@/components/nav/primaryNavigation'
import { getSiteSettings } from '@/lib/api'

import { AboutIntro, Strengths } from './About'
import { Datasets } from './Datasets'
import { Research } from './Research'
import { Solutions } from './Solutions'
import styles from './PageBlocks.module.css'

type Props = { blocks: BlockDTO[]; path: string; locale: Locale }

const intros = {
  [solutionsPath]: {
    style: styles.solutions,
    zh: 'SPATIALVERSE 平台',
    en: 'SPATIALVERSE PLATFORM',
  },
  [datasetsPath]: { style: styles.datasets, zh: '示例数据集', en: 'EXAMPLE DATASETS' },
  [researchPath]: {
    style: styles.research,
    zh: 'SpatialVerse团队的学术成就',
    en: 'RESEARCH PAPERS',
  },
}

// Only specialize the known sequences. Keep every additional CMS block in its authored position.
export async function PageBlocks({ blocks, path, locale }: Props) {
  const [hero, content, strengths] = blocks
  if (
    hero?.blockType !== 'hero' ||
    hero.image ||
    hero.primaryCta ||
    hero.secondaryCta ||
    hero.description
  ) {
    return <Blocks blocks={blocks} locale={locale} />
  }

  if (
    path === aboutPath &&
    content?.blockType === 'richTextSection' &&
    strengths?.blockType === 'cardGrid'
  ) {
    return (
      <>
        <AboutIntro hero={hero} content={content} locale={locale} />
        <Strengths block={strengths} />
        <Blocks blocks={blocks.slice(3)} locale={locale} />
      </>
    )
  }

  let body
  if (path === solutionsPath && content?.blockType === 'cardGrid') {
    body = <Solutions block={content} />
  } else if (path === datasetsPath && content?.blockType === 'cardGrid') {
    const settings = await getSiteSettings()
    body = (
      <Datasets
        block={content}
        locale={locale}
        email={settings.email}
        huggingFace={settings.socialLinks.huggingface}
      />
    )
  } else if (path === researchPath && content?.blockType === 'researchList') {
    body = <Research block={content} locale={locale} />
  } else {
    return <Blocks blocks={blocks} locale={locale} />
  }

  const intro = intros[path]
  return (
    <>
      <header className={`${styles.intro} ${intro.style}`}>
        <div>{hero.label && hero.label !== hero.heading ? hero.label : intro[locale]}</div>
        <h1>{hero.heading}</h1>
        {hero.subheading && <p>{hero.subheading}</p>}
      </header>
      {body}
      <Blocks blocks={blocks.slice(2)} locale={locale} />
    </>
  )
}
