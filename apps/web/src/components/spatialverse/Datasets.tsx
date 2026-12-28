'use client'

import type { CardGridBlockDTO, Locale } from '@repo/types'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { ContactDialog } from '@/components/contact/ContactDialog'
import { datasetsPath } from '@/components/nav/primaryNavigation'
import { localePath } from '@/lib/i18n'
import { uiStrings } from '@/lib/ui'

import { dataset } from './datasetCatalog'
import styles from './Datasets.module.css'

type Props = {
  block: CardGridBlockDTO
  locale: Locale
  email: string | null
  huggingFace: string | null
}

function Thumbnail({ src }: { src?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- supports both CMS uploads and the original CDN
    <img src={src} loading="lazy" alt="" className="size-full bg-[#ececec] object-contain" />
  ) : null
}

function DownloadMark({ selected }: { selected: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={selected ? 'M4 12l5 5L20 6' : 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'} />
    </svg>
  )
}

export function Datasets({ block, locale, email, huggingFace }: Props) {
  const zh = locale === 'zh'
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<number[]>([])
  const drawer = useRef<HTMLDialogElement>(null)
  const items = block.cards.map((card, id) => ({ ...dataset(card, locale), id }))
  const selection = selected.map((index) => items[index]).filter(Boolean)
  const contact = email && <a href={`mailto:${email}`}>{email}</a>
  const toggle = (id: number) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]))
  return (
    <section className={styles.gallery}>
      <div className={styles.filters}>
        {['', '3D', '2D'].map((type) => (
          <button
            type="button"
            key={type}
            aria-pressed={filter === type}
            onClick={() => setFilter(type)}
          >
            {type ? `${type} ${zh ? '数据集' : 'Datasets'}` : zh ? '全部' : 'All'}
          </button>
        ))}
      </div>
      <div className={styles.grid}>
        {items.map((item, id) => {
          if (filter && filter !== item.category) return null
          const active = selected.includes(id)
          return (
            <button
              type="button"
              className={styles.card}
              key={id}
              onClick={() => {
                if (!active) toggle(id)
                drawer.current?.showModal()
              }}
              aria-label={item.title}
              aria-haspopup="dialog"
              aria-pressed={active}
            >
              <span className={styles.thumbnail}>
                <Thumbnail src={item.image} />
              </span>
              <span className={styles.info}>
                <strong>{item.title}</strong>
                <span className={styles.formats}>
                  {item.formats.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </span>
                {item.description}
              </span>
              <span className={styles.mark}>
                <DownloadMark selected={active} />
              </span>
            </button>
          )
        })}
      </div>
      <div className={styles.more}>
        {contact && (
          <p>
            {zh ? '需要更多数据集？请联系我们' : 'Need more data? Contact us'} {contact}
          </p>
        )}
        {huggingFace && (
          <a href={huggingFace} target="_blank" rel="noreferrer">
            {zh ? '探索我们的 HuggingFace 主页' : 'Explore our datasets on Hugging Face'}
          </a>
        )}
        <noscript>
          <a href={`https://spatial-verse.com${datasetsPath}`}>
            {zh ? '前往官网下载' : 'Download from SpatialVerse'}
          </a>
        </noscript>
      </div>
      <button
        type="button"
        className={styles.fab}
        aria-haspopup="dialog"
        onClick={() => drawer.current?.showModal()}
      >
        <span aria-live="polite">{selection.length}</span>
        {zh ? '免费下载' : 'Free download'}
      </button>
      <dialog
        ref={drawer}
        className={styles.drawer}
        aria-label={zh ? '我的下载' : 'My downloads'}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close()
        }}
      >
        <div className={styles.contents}>
          <div className={styles.bar}>
            <h2>{zh ? '我的下载' : 'My downloads'}</h2>
            <button
              type="button"
              aria-label={uiStrings(locale).close}
              onClick={() => drawer.current?.close()}
            >
              ×
            </button>
          </div>
          <ul className={styles.list}>
            {selection.length === 0 && (
              <li className="justify-center text-soft">
                {zh ? '购物车为空，请添加数据集。' : 'Select a dataset to get started.'}
              </li>
            )}
            {selection.map((item) => (
              <li key={item.id}>
                <span className="size-[72px] shrink-0 overflow-hidden rounded-lg bg-background">
                  <Thumbnail src={item.image} />
                </span>
                <div className="flex-1">
                  {item.href ? (
                    <Link href={localePath(locale, item.href)} className="text-accent underline">
                      {item.title} ↗
                    </Link>
                  ) : (
                    <strong>{item.title}</strong>
                  )}
                  <div className={styles.formats}>
                    {item.formats.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-label={`${zh ? '移除' : 'Remove'} ${item.title}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.checkout}>
            {selection.length > 0 && email ? (
              <ContactDialog
                label={zh ? '申请下载示例数据集' : 'Request sample datasets'}
                heading={zh ? '数据集下载申请' : 'Dataset request'}
                locale={locale}
                email={email}
                phone={null}
                datasets={selection.map((item) => item.title)}
                className={styles.request}
              />
            ) : (
              <button type="button" className={styles.request} disabled>
                {zh ? '下载示例数据集' : 'Download sample datasets'}
              </button>
            )}
            <p>
              {email &&
                (zh ? '可通过邮件申请所选数据集，或' : 'Request the selected data by email or ')}
              <a href={`https://spatial-verse.com${datasetsPath}`} target="_blank" rel="noreferrer">
                {zh ? '前往官网选择并下载' : 'select and download on the official site'} ↗
              </a>
            </p>
          </div>
        </div>
      </dialog>
    </section>
  )
}
