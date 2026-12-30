import type { Block, Field } from 'payload'
import { imageField, linkFields, urlField } from '../fields/content'

const text = (name: string): Field => ({ name, type: 'text', required: true })
const description = (): Field => ({ name: 'description', type: 'textarea' })
const items = (fields: Field[], name = 'items'): Field => ({
  name,
  type: 'array',
  required: true,
  minRows: 1,
  fields,
})
const section = (slug: string, label: string, fields: Field[]): Block => ({
  slug,
  labels: { singular: label, plural: label },
  interfaceName: slug[0].toUpperCase() + slug.slice(1) + 'Block',
  fields: [text('heading'), ...fields],
})

export const siteBlocks: Block[] = [
  section('video', '视频', [urlField('src'), imageField('poster')]),
  section('cardGrid', '卡片网格', [
    items([text('title'), description(), imageField('image'), urlField('href', false)], 'cards'),
  ]),
  section('stats', '统计数据', [items([text('value'), text('label')])]),
  section('callToAction', '行动引导', [description(), ...linkFields()]),
  section('postList', '文章列表', [
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: { archived: { equals: false } },
      admin: { description: '留空显示所有栏目。' },
    },
    {
      name: 'limit',
      type: 'number',
      required: true,
      defaultValue: 3,
      min: 1,
      max: 12,
      validate: (value: unknown) =>
        (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12) ||
        '请输入 1 到 12 之间的整数。',
    },
  ]),
  section('contactForm', '联系表单', [
    {
      name: 'recipient',
      type: 'email',
      required: true,
      admin: { description: '公开收件邮箱。访客通过自己的邮件应用发送。' },
    },
  ]),
  section('faq', '常见问题', [
    items([text('question'), { name: 'answer', type: 'textarea', required: true }]),
  ]),
]
