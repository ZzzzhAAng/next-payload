'use client'

import type { CardGridCardDTO } from '@repo/types'
import { useState } from 'react'

import { DemoVideo } from './DemoVideo'
import styles from './About.module.css'

const previews: Record<string, string> = {
  数据储备: 'data',
  Data: 'data',
  技术卓越: 'technology',
  Technology: 'technology',
  工程强化: 'engineering',
  Engineering: 'engineering',
  安全保证: 'safety',
  Safety: 'safety',
}

export function StrengthCards({ cards }: { cards: CardGridCardDTO[] }) {
  const [selected, setSelected] = useState(0)
  return (
    <div className={styles.panels}>
      {cards.map((card, index) => {
        const active = selected === index
        const preview = previews[card.title]
        return (
          <button
            type="button"
            key={index}
            aria-expanded={active}
            className={styles.panel}
            onMouseEnter={() => setSelected(index)}
            onFocus={() => setSelected(index)}
            onClick={() => setSelected(index)}
          >
            {preview && <DemoVideo name={preview} active={active} />}
            <span className={styles.number}>{String(index + 1).padStart(2, '0')} /</span>
            <span className={styles.name}>{card.title}</span>
            <span className={styles.description}>{card.description}</span>
          </button>
        )
      })}
    </div>
  )
}
