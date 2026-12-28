import type { CardGridBlockDTO, HeroBlockDTO, Locale, RichTextSectionBlockDTO } from '@repo/types'

import { StrengthCards } from './StrengthCards'
import styles from './About.module.css'

const logoFiles = [
  '1786503557879/75F810788BC68A1737B8C2587E4D120D.png',
  '1786503723178/6CBF0E66193C3B8ADCCE4D0CD43CC2BE.png',
  '1786503723161/1223B8D9DF8F6B67847407BD17015ED1.png',
  '1786503722994/75F810788BC68A1737B8C2587E4D120D.png',
  '1786504213865/D06F93881CF2DD092060F6BB5AC96682.png',
  '1786504213991/26736282BE3577289856D7FF2CBFCE5C.png',
  '1786504214099/1EF9D33865F004309B7C888B3347B101.png',
  '1786504214141/0F882169C4C8442938A742FB34A30A88.png',
  '1786504214142/6D35163E40B25A9FAF3BD24BF63C6D9C.png',
  '1786504214182/0266FCF9620D8A9CB3473C1AE0DE68AD.png',
  '1786504214208/C03A6024091D96F6A97574DB6B1308BE.png',
  '1786504214286/CCF6B7EA3783C502261B0EFF04AAF087.png',
  '1786504214367/6EF76EFAB5B46BCFE3C4DF4EFFED9C80.png',
  '1786504214377/AE0B325BB1518B4A69B5C9361262267B.png',
  '1786504214420/B1F654C698027B26F5F1BC3BC4C01749.png',
  '1786504214415/4D3813B69A2B68611880BAA247EB1670.png',
  '1786504214524/B78D959DDC90DFD6ABC0E0BC1EAB61F1.png',
  '1786504214729/F542DFADF954EA762602131D6E64D5C1.png',
]

export function AboutIntro({
  hero,
  content,
  locale,
}: {
  hero: HeroBlockDTO
  content: RichTextSectionBlockDTO
  locale: Locale
}) {
  return (
    <section className={styles.intro}>
      <div className={styles.title}>
        <h1>{hero.heading}</h1>
        {locale === 'en' && <p>{hero.subheading}</p>}
      </div>
      <div className={styles.globe}>
        <div className={styles.copy} dangerouslySetInnerHTML={{ __html: content.html }} />
      </div>
    </section>
  )
}

export function Strengths({ block }: { block: CardGridBlockDTO }) {
  const logos = logoFiles.map((file) => (
    // eslint-disable-next-line @next/next/no-img-element -- partner marks are served directly from the brand CDN
    <img
      key={file}
      loading="lazy"
      alt=""
      src={`https://qhstaticssl.kujiale.com/image/png/${file}`}
    />
  ))
  return (
    <section className={styles.strengths}>
      <div className={styles.title}>
        <h2>{block.label}</h2>
      </div>
      <div className={styles.subheading}>
        <span>SPATIALVERSE ·</span> {block.heading}
      </div>
      <StrengthCards cards={block.cards} />
      <div className={styles.partners} aria-hidden="true">
        {[0, 1].map((row) => (
          <div className={styles.ribbon} key={row}>
            <div>{logos}</div>
            <div>{logos}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
