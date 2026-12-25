import type { StatsBlockDTO } from '@repo/types'

import { CountUp } from '@/components/motion/CountUp'
import { Reveal } from '@/components/motion/Reveal'

export function StatsBlock({ block }: { block: StatsBlockDTO }) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {block.items.map((item, index) => (
            <div
              key={index}
              className="rounded-card bg-gradient-to-br from-accent-strong to-accent p-6 text-white shadow-card"
            >
              <div className="font-heading text-4xl font-bold">
                <CountUp value={item.value} />
              </div>
              <div className="mt-2 text-sm opacity-90">{item.label}</div>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
