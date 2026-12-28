import type { Locale, ResearchItemDTO, ResearchListBlockDTO } from '@repo/types'
import Image from 'next/image'
import Link from 'next/link'

import { researchPath } from '@/components/nav/primaryNavigation'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import styles from './Research.module.css'

// The original research cards link to this page. Supply the publication resources
// for those cards only, keeping explicit links entered by editors.
const resources: Record<string, { Paper?: string; GitHub?: string; Datasets?: string }> = {
  'Syn-GRPO': {
    Paper: 'https://arxiv.org/abs/2511.19343',
    GitHub: 'https://github.com/hqhQAQ/Syn-GRPO',
  },
  SPEAR: {
    Paper: 'https://arxiv.org/abs/2607.06701',
    GitHub: 'https://github.com/spear-sim/spear',
  },
  SpatiaLQA: {
    Paper: 'https://arxiv.org/abs/2602.20901',
    GitHub: 'https://github.com/xieyc99/SpatiaLQA',
  },
  Arcadia: { Paper: 'https://arxiv.org/abs/2512.00076' },
  'SAGE 3D': {
    Paper: 'https://arxiv.org/html/2510.21307v1',
    GitHub: 'https://sage-3d.github.io/',
    Datasets: 'https://huggingface.co/datasets/spatialverse/SAGE-3D_VLN_Data',
  },
  InteriorGS: {
    GitHub: 'https://github.com/manycore-research/InteriorGS',
    Datasets: 'https://huggingface.co/datasets/spatialverse/InteriorGS',
  },
  SpatialLM: {
    Paper: 'https://arxiv.org/abs/2506.07491',
    GitHub: 'https://github.com/manycore-research/SpatialLM',
    Datasets: 'https://huggingface.co/datasets/manycore-research/SpatialLM-Dataset',
  },
  'Data-driven Digital Lighting Design for Residential Indoor Spaces': {
    Paper: 'https://coohom.github.io/LIGHTING/static/pdf/paper.pdf',
    Datasets: 'https://coohom.github.io/MINERVAS/',
  },
  Structured3D: {
    Paper: 'https://arxiv.org/abs/1908.00222',
    Datasets: 'https://structured3d-dataset.org/',
  },
  InteriorNet: {
    Paper: 'https://interiornet.org/items/interiornet_paper.pdf',
    Datasets: 'https://interiornet.org/',
  },
}

function Paper({
  item,
  locale,
  featured,
}: {
  item: ResearchItemDTO
  locale: Locale
  featured: boolean
}) {
  const customLink = item.href && item.href !== researchPath ? localePath(locale, item.href) : null
  const links = resources[item.title.split(':')[0]]
  return (
    <article className={featured ? styles.featured : styles.row}>
      {item.image && (
        <div className={styles.picture}>
          <Image
            src={item.image.url}
            alt={item.image.alt}
            fill
            sizes={featured ? '(max-width: 1023px) 88vw, 30vw' : '(max-width: 1023px) 88vw, 182px'}
            className="object-cover"
          />
        </div>
      )}
      <div className={styles.body}>
        <p>{[item.venue, item.year].filter(Boolean).join(' ')}</p>
        <h3>{item.title}</h3>
        <div className={styles.links}>
          {customLink ? (
            <Link href={customLink}>{uiStrings(locale).learnMore} ↗</Link>
          ) : (
            Object.entries(links ?? {}).map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer">
                {label} ↗
              </a>
            ))
          )}
        </div>
      </div>
    </article>
  )
}

export function Research({ block, locale }: { block: ResearchListBlockDTO; locale: Locale }) {
  const years = Map.groupBy(block.items, (item) => item.year)
  return (
    <section className={styles.timeline}>
      {[...years.entries()]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([year, items], i) => {
          const papers = items.toSorted((a, b) => Number(!!a.venue) - Number(!!b.venue))
          const featured = i === 0 ? papers.slice(0, 3) : []
          return (
            <section className={styles.year} key={year}>
              <h2>{year}</h2>
              <div className={styles.posts}>
                {featured.length > 0 && (
                  <div className={styles.highlights}>
                    {featured.map((item) => (
                      <Paper key={item.title} item={item} locale={locale} featured />
                    ))}
                  </div>
                )}
                {papers.slice(featured.length).map((item) => (
                  <Paper key={item.title} item={item} locale={locale} featured={false} />
                ))}
              </div>
            </section>
          )
        })}
    </section>
  )
}
