import type { Block } from 'payload'

export const ResearchListBlock: Block = {
  slug: 'researchList',
  interfaceName: 'ResearchListBlock',
  fields: [
    {
      name: 'label',
      type: 'text',
      admin: { description: '标题上方的小标签，如「研究」。' },
    },
    {
      name: 'heading',
      type: 'text',
      required: true,
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'link',
      type: 'group',
      label: '区块链接',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'href', type: 'text' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'venue', type: 'text' },
        { name: 'year', type: 'text', required: true },
        { name: 'title', type: 'text', required: true },
        { name: 'image', type: 'upload', relationTo: 'media' },
        { name: 'href', type: 'text' },
      ],
    },
  ],
}
