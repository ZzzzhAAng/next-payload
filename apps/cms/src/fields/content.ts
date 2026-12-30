import { isSiteLink } from '@repo/types/page'
import type { Field } from 'payload'
import { imageMimeTypes } from '../collections/Media'

export const imageField = (name: string): Field => ({
  name,
  type: 'upload',
  relationTo: 'media',
  filterOptions: { mimeType: { in: imageMimeTypes } },
})

export const seoField = (): Field => ({
  name: 'seo',
  label: 'SEO 与分享',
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

export const linkFields = (): Field[] => [
  { name: 'label', type: 'text', required: true },
  urlField(),
]
