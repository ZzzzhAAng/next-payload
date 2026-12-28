import type { CollectionConfig } from 'payload'

import { revalidateWeb } from '../utilities/revalidate'

// Uploads can appear in either locale, including nested blocks, rich text and post covers.
const revalidateMediaConsumers = () => revalidateWeb(['pages', 'posts'])

export const Media: CollectionConfig<'media'> = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    afterChange: [
      async ({ operation }) => {
        if (operation === 'update') await revalidateMediaConsumers()
      },
    ],
    afterDelete: [revalidateMediaConsumers],
    afterRead: [
      ({ doc }) => {
        // Tag invalidation cannot evict optimized images when a replacement keeps its filename.
        if (doc.url?.startsWith('/api/media/file/') && doc.updatedAt) {
          doc.url = `${doc.url}?v=${Date.parse(doc.updatedAt)}`
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: true,
}
