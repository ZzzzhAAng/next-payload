'use client'

import type { Locale } from '@repo/types'
import { useRef, useState, type FormEvent } from 'react'

import { uiStrings } from '@/lib/ui'

export function ContactDialog({
  label,
  heading,
  locale,
  email,
  phone,
  datasets,
  className = 'primary-button',
}: {
  label: string
  heading: string
  locale: Locale
  email: string | null
  phone: string | null
  datasets?: string[]
  className?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [opened, setOpened] = useState(false)
  const [length, setLength] = useState(0)
  const zh = locale === 'zh'
  const interests = zh
    ? ['世界重建', 'SimReady 资产', '2D 合成图像', '数据采集', '模型测评', '学术合作']
    : [
        'World reconstruction',
        'SimReady assets',
        '2D synthetic images',
        'Data collection',
        'Model evaluation',
        'Research',
      ]
  const fields = [
    { name: 'given-name', label: zh ? '名字' : 'First name', required: true },
    { name: 'family-name', label: zh ? '姓氏' : 'Last name', required: true },
    { name: 'email', label: zh ? '电子邮件' : 'Email', required: true, type: 'email' },
    { name: 'organization', label: zh ? '公司' : 'Company' },
    { name: 'tel', label: zh ? '电话号码' : 'Phone', type: 'tel' },
  ]
  const topic = zh ? '感兴趣的内容' : 'Interests'
  const message = zh ? '留言' : 'Message'

  // The CMS only supplies an address. The visitor reviews and sends the draft in their mail app.
  function compose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const body = [
      [zh ? '数据集' : 'Datasets', datasets?.join(', ')],
      ...fields.map((field) => [field.label, data.get(field.name)]),
      [topic, data.getAll('interest').join(', ')],
      [message, data.get('message')],
    ]
      .filter(([, value]) => value)
      .map((entry) => entry.join(' — '))
      .join('\n')
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(heading)}&body=${encodeURIComponent(body)}`
  }

  return (
    <>
      <a
        href={email ? `mailto:${email}` : `tel:${phone}`}
        className={className}
        aria-haspopup="dialog"
        onClick={(event) => {
          if (dialog.current?.showModal && !event.metaKey && !event.ctrlKey) {
            event.preventDefault()
            setOpened(true)
            dialog.current.showModal()
          }
        }}
      >
        {label}
      </a>
      <dialog
        ref={dialog}
        aria-label={heading}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(876px,92vw)] overflow-y-auto rounded-card bg-surface text-left text-sm whitespace-normal text-foreground shadow-dialog backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        {opened && (
          <div className="p-6 sm:px-12 sm:py-10">
            <button
              type="button"
              aria-label={uiStrings(locale).close}
              onClick={() => dialog.current?.close()}
              className="absolute top-4 right-4 size-10 cursor-pointer text-3xl font-light text-soft"
            >
              ×
            </button>
            <h2 className="text-3xl font-bold sm:text-4xl">{heading}</h2>
            {datasets && <p className="mt-4 text-accent-deep">{datasets.join(' · ')}</p>}
            <p className="mt-4 text-base">
              {zh
                ? '请填写以下信息，在邮件应用中确认并发送，或直接联系 '
                : 'Review and send your draft in your mail app, or contact '}
              {email && (
                <a className="text-accent-deep underline" href={`mailto:${email}`}>
                  {email}
                </a>
              )}
              {phone && (
                <a className="ml-2 underline" href={`tel:${phone}`}>
                  {phone}
                </a>
              )}
            </p>
            {email && (
              <form onSubmit={compose} className="mt-6 grid gap-4 sm:grid-cols-2">
                {fields.map((field) => (
                  <label key={field.name} className={field.type === 'email' ? 'col-span-full' : ''}>
                    {field.label}
                    {field.required && ' *'}
                    <input
                      name={field.name}
                      type={field.type ?? 'text'}
                      autoComplete={field.name}
                      placeholder={field.type === 'email' ? 'you@company.com' : field.label}
                      required={field.required}
                      maxLength={120}
                      className="mt-1.5 block w-full rounded-md border border-black/15 bg-white px-3 py-2.5"
                    />
                  </label>
                ))}
                <fieldset className="col-span-full flex flex-wrap gap-2">
                  <legend className="mb-2">{topic}</legend>
                  {interests.map((text) => (
                    <label
                      key={text}
                      className="cursor-pointer rounded-pill border border-border px-4 py-2 text-xs has-checked:border-accent has-checked:bg-indigo-50 has-focus-visible:outline"
                    >
                      <input type="checkbox" className="sr-only" name="interest" value={text} />
                      {text}
                    </label>
                  ))}
                </fieldset>
                <label className="relative col-span-full">
                  {message}
                  <textarea
                    name="message"
                    maxLength={300}
                    rows={3}
                    onChange={(event) => setLength(event.target.value.length)}
                    className="mt-1.5 block w-full rounded-md border border-black/15 bg-white p-3 pb-6"
                  />
                  <span className="absolute right-3 bottom-1 text-xs text-soft">{length}/300</span>
                </label>
                <button className="col-span-full mt-3 cursor-pointer rounded-full bg-foreground py-3.5 font-semibold text-white">
                  {zh ? '打开邮件应用' : 'Open email app'}
                </button>
              </form>
            )}
          </div>
        )}
      </dialog>
    </>
  )
}
