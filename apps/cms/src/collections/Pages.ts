import type { CollectionConfig } from 'payload'

import { contentBlocks } from '../blocks'
import { pagesBySlugEndpoint } from '../endpoints/pages'
import { seoFields } from '../fields/seo'
import { revalidateWeb } from '../utilities/revalidate'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    defaultColumns: ['title_zh', 'slug', '_status', 'updatedAt'],
    useAsTitle: 'title_zh',
    // Preview relies on the CMS auth cookie being available on the web host
    // (localhost shares cookies across ports). Cross-domain preview is TODO.
    preview: (doc) => {
      const slug = typeof doc.slug === 'string' ? doc.slug : null

      if (!slug) {
        return null
      }

      const webURL = (process.env.WEB_URL ?? 'http://localhost:3001').replace(/\/+$/, '')

      return `${webURL}/zh/preview?slug=${encodeURIComponent(slug)}`
    },
  },
  access: {
    read: ({ req: { user } }) => {
      if (user) {
        return true
      }

      return {
        _status: {
          equals: 'published',
        },
      }
    },
  },
  defaultSort: '-updatedAt',
  endpoints: [pagesBySlugEndpoint],
  hooks: {
    afterChange: [
      async ({ doc }) => {
        await revalidateWeb(['pages', `page:${doc.id}`])
      },
    ],
    afterDelete: [
      async ({ id }) => {
        await revalidateWeb(['pages', `page:${id}`])
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'title_zh',
          type: 'text',
          required: true,
          label: '标题（中文）',
        },
        {
          name: 'title_en',
          type: 'text',
          required: true,
          label: 'Title (English)',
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
      },
    },
    {
      name: 'content_zh',
      type: 'blocks',
      label: '页面内容（中文）',
      blocks: contentBlocks,
    },
    {
      name: 'content_en',
      type: 'blocks',
      label: 'Page content (English)',
      blocks: contentBlocks,
    },
    {
      name: 'seo_zh',
      type: 'group',
      label: 'SEO（中文）',
      fields: seoFields,
    },
    {
      name: 'seo_en',
      type: 'group',
      label: 'SEO (English)',
      fields: seoFields,
    },
  ],
  versions: {
    drafts: true,
  },
}
