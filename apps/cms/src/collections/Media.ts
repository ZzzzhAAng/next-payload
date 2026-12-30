import type { CollectionConfig } from 'payload'

import { revalidateWeb } from '../utilities/revalidate'

// Media is also used for downloadable files in rich text.
export const imageMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    afterChange: [
      async ({ operation, req }) => {
        if (operation === 'update') await revalidateWeb(req, ['pages', 'posts', 'site-settings'])
      },
    ],
    afterDelete: [
      async ({ req }) => {
        await revalidateWeb(req, ['pages', 'posts', 'site-settings'])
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
  upload: {
    staticDir: process.env.CMS_MEDIA_DIR || 'media',
  },
}
