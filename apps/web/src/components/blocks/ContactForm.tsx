'use client'

import type { Language } from '@repo/types/page'
import { useState } from 'react'

export function ContactForm({ recipient, lang }: { lang: Language; recipient: string }) {
  const en = lang === 'en'
  const [opened, setOpened] = useState(false)
  if (!recipient) return null
  return (
    <form
      className="grid max-w-2xl gap-5 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = String(data.get('name')).trim()
        const message = String(data.get('message')).trim()
        const body = `${message}\n\n${name}\n${data.get('email')}`
        const subject = encodeURIComponent(en ? 'Website message' : '网站留言')
        window.location.href = `mailto:${encodeURIComponent(recipient).replace('%40', '@')}?subject=${subject}&body=${encodeURIComponent(body)}`
        setOpened(true)
      }}
    >
      <label>
        {en ? 'Name' : '姓名'}
        <input
          name="name"
          autoComplete="name"
          required
          maxLength={60}
          pattern={'.*\\S.*'}
          className="contact-field"
        />
      </label>
      <label>
        {en ? 'Email' : '邮箱'}
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={180}
          className="contact-field"
        />
      </label>
      <label className="sm:col-span-2">
        {en ? 'Message' : '留言'}
        <textarea
          name="message"
          required
          maxLength={800}
          rows={5}
          className="contact-field"
          onChange={(event) =>
            event.target.setCustomValidity(
              event.target.value.trim() ? '' : en ? 'Enter a message.' : '请填写留言内容。',
            )
          }
        />
      </label>
      <div className="sm:col-span-2">
        <button className="cursor-pointer rounded-lg bg-teal-900 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800">
          {en ? 'Open email app' : '打开邮件应用'}
        </button>
        <p role="status" className="mt-3 text-sm leading-6 text-zinc-600">
          {en
            ? opened
              ? 'Review and send the draft in your email app, or write to'
              : 'Send your draft in your email app to'
            : opened
              ? '请在邮件应用中确认并发送。若未打开，请直接发信至'
              : '此表单会生成邮件草稿，请在邮件应用中发送至'}{' '}
          {recipient}
        </p>
      </div>
    </form>
  )
}
