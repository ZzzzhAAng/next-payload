import type { CollectionConfig } from 'payload'

import { Hero } from '../blocks/Hero'
import { MediaBlock } from '../blocks/MediaBlock'
import { RichTextSection } from '../blocks/RichTextSection'
import { pagesBySlugEndpoint } from '../endpoints/pages'
import { revalidateWeb } from '../utilities/revalidate'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    useAsTitle: 'title',
    // Preview relies on the CMS auth cookie being available on the web host
    // (localhost shares cookies across ports). Cross-domain preview is TODO.
    preview: (doc) => {
      const slug = typeof doc.slug === 'string' ? doc.slug : null

      if (!slug) {
        return null
      }

      const webURL = (process.env.WEB_URL ?? 'http://localhost:3001').replace(/\/+$/, '')

      return `${webURL}/preview?slug=${encodeURIComponent(slug)}`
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
      name: 'title',
      type: 'text',
      required: true,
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
      name: 'content',
      type: 'blocks',
      blocks: [Hero, RichTextSection, MediaBlock],
    },
  ],
  versions: {
    drafts: true,
  },
}
