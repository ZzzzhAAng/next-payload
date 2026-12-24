import type { Block } from 'payload'

export const PostListBlock: Block = {
  slug: 'postList',
  interfaceName: 'PostListBlock',
  fields: [
    {
      name: 'heading',
      type: 'text',
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
    },
    {
      name: 'limit',
      type: 'number',
      defaultValue: 3,
      min: 1,
      max: 12,
    },
  ],
}
