import type { CollectionConfig } from 'payload'

import { categoriesDtoEndpoint } from '../endpoints/categories'
import { revalidateWeb } from '../utilities/revalidate'

/**
 * News / insights / updates categories. The three launch categories are
 * seeded from the admin UI; the collection stays open-ended so new columns
 * can be added without a deploy.
 */
export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name_zh',
    defaultColumns: ['name_zh', 'slug', 'updatedAt'],
    description: '信息发布栏目（新闻发布 / 行业资讯 / 最新动态）。',
  },
  access: {
    read: () => true,
  },
  endpoints: [categoriesDtoEndpoint],
  hooks: {
    afterChange: [
      async ({ doc, previousDoc }) => {
        const tags = new Set<string>(['categories', `posts:category:${doc.slug}`])
        if (previousDoc?.slug && previousDoc.slug !== doc.slug) {
          tags.add(`posts:category:${previousDoc.slug}`)
        }
        await revalidateWeb([...tags])
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await revalidateWeb(['categories', `posts:category:${doc.slug}`])
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name_zh',
          type: 'text',
          required: true,
          label: '名称（中文）',
        },
        {
          name: 'name_en',
          type: 'text',
          required: true,
          label: 'Name (English)',
        },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        position: 'sidebar',
        description: 'URL 片段，如 news / insights / updates。',
      },
    },
    {
      name: 'description_zh',
      type: 'textarea',
      label: '描述（中文）',
    },
    {
      name: 'description_en',
      type: 'textarea',
      label: 'Description (English)',
    },
  ],
}
