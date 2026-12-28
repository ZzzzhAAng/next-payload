import type { StatsBlockDTO } from '@repo/types'

import { CountUp } from '@/components/motion/CountUp'
import { Reveal } from '@/components/motion/Reveal'

import styles from './StatsBlock.module.css'

export function StatsBlock({ block, featured }: { block: StatsBlockDTO; featured?: boolean }) {
  return (
    <section className={featured ? `${styles.band} ${styles.featured}` : styles.band}>
      {block.items.map((item, index) => (
        <Reveal key={index} delay={index * 65} className={styles.tile}>
          <div className={styles.face}>
            <div className="text-[40px] leading-none font-extrabold text-[#2b0b63] wrap-anywhere">
              <CountUp value={item.value} />
            </div>
            <div className="mt-1.5 text-[13px] leading-[18px] text-heading">{item.label}</div>
          </div>
        </Reveal>
      ))}
    </section>
  )
}
