'use client'

import type { CardGridBlockDTO } from '@repo/types'
import Image from 'next/image'
import { useEffect, useRef } from 'react'

import { motionAllowed, trackScroll, whenMatches } from '@/components/motion/motion'

import { DemoVideo } from './DemoVideo'
import styles from './Solutions.module.css'

// Match the bilingual CMS cards by their shared media, even when reordered.
const demos: Record<string, { name: string; tags: string[] }> = {
  'FE2085E854E358B01EB69EE7A2320F34.png': {
    name: 'world',
    tags: ['3DGS', 'OpenUSD', 'GLB', 'Scene', 'Object'],
  },
  'D6D2C2385E42915364D735CDB4824DFA.png': {
    name: 'sim-ready',
    tags: ['OpenUSD', 'SimReady', 'IsaacSim', 'MuJoCo'],
  },
  'CBC81D2EAA1DD3ABD8681AC1BD08978F.png': {
    name: 'synthetic',
    tags: ['RGB', 'Semantic', 'Depth', 'Normals', 'Point Cloud'],
  },
  '36E1DD139C2B5157D191EC58B3B5B582.png': {
    name: 'collection',
    tags: ['Simulation', 'Data Collection'],
  },
  'DD9ED1854CF38CF684F23E0B21DC94DF.png': {
    name: 'evaluation',
    tags: ['Benchmarks', 'Evaluation', 'Embodied AI', 'Spatial Model'],
  },
}

export function Solutions({ block }: { block: CardGridBlockDTO }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const stage = ref.current
    if (!stage) return
    return whenMatches(motionAllowed, () => {
      const header = parseFloat(getComputedStyle(stage).getPropertyValue('--header-height'))
      const stop = trackScroll(() => {
        const top = stage.getBoundingClientRect().top
        const progress = Math.min(1, Math.max(0, 1 - (top - header) / 350))
        stage.style.setProperty('--progress', String(progress))
      })
      return () => {
        stop()
        stage.style.removeProperty('--progress')
      }
    })
  }, [])

  return (
    <div ref={ref} className={styles.chapters}>
      {block.cards.map((card, index) => {
        const demo = demos[card.icon?.url.split(/[?#]/)[0].split('/').pop() ?? '']
        return (
          <section className={styles.chapter} id={`sol-${index}`} key={index}>
            <span className={styles.counter}>
              {String(index + 1).padStart(2, '0')}/{block.cards.length}
            </span>
            <div className={styles.content}>
              <h2>{card.title}</h2>
              <div className={styles.row}>
                <div className={styles.glass}>
                  <p>{card.description}</p>
                  {demo && (
                    <ul>
                      {demo.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className={styles.visual}>
                  {demo ? (
                    <DemoVideo name={demo.name} />
                  ) : (
                    card.icon && (
                      <Image
                        src={card.icon.url}
                        alt={card.icon.alt}
                        fill
                        sizes="55vw"
                        className="object-contain"
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
