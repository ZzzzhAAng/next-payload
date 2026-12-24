import type { Block, Field } from 'payload'

const ctaFields: Field[] = [
  { name: 'label', type: 'text' },
  { name: 'href', type: 'text' },
]

export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  fields: [
    {
      name: 'label',
      type: 'text',
      admin: { description: '标题上方的小标签，如「空间智能引擎」。' },
    },
    {
      name: 'heading',
      type: 'text',
      required: true,
    },
    {
      name: 'subheading',
      type: 'textarea',
    },
    {
      name: 'description',
      type: 'textarea',
      admin: { description: 'Hero 内的较长说明文字（可选）。' },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'primaryCta',
      type: 'group',
      label: '主按钮',
      fields: ctaFields,
    },
    {
      name: 'secondaryCta',
      type: 'group',
      label: '次按钮',
      fields: ctaFields,
    },
  ],
}
