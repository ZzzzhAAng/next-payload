import { isSiteLink } from '@repo/types/page'
import type { Field } from 'payload'
import { imageMimeTypes } from '../collections/Media'

export const imageField = (name: string): Field => ({
  name,
  type: 'upload',
  relationTo: 'media',
  filterOptions: { mimeType: { in: imageMimeTypes } },
})

export const seoField = (name = 'seo'): Field => ({
  name,
  label: name === 'seo' ? '中文 SEO 与分享' : '英文 SEO 与分享',
  type: 'group',
  fields: [
    { name: 'title', type: 'text' },
    { name: 'description', type: 'textarea' },
    imageField('image'),
    { name: 'noIndex', type: 'checkbox', label: '禁止搜索引擎索引' },
  ],
})

export const urlField = (name = 'href', required = true): Field => ({
  name,
  type: 'text',
  required,
  admin: { description: '填写以 / 开头的站内路径或完整的 HTTP(S) 地址。' },
  validate: (value: unknown) =>
    (!required && !value) || isSiteLink(value) || '请输入有效的站内路径或 HTTP(S) 地址。',
})

export const linkFields = (bilingual = false): Field[] => [
  { name: 'label', type: 'text', required: true },
  ...(bilingual ? [{ name: 'labelEn', type: 'text' as const, label: '英文标签' }] : []),
  urlField(),
]
