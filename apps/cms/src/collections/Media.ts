import { APIError, type CollectionConfig } from 'payload'

import { protectMedia } from '../utilities/mediaReferences'
import { revalidateWeb } from '../utilities/revalidate'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    beforeDelete: [async ({ req, id }) => protectMedia(req, id)],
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
    // Payload reports missing files as storage failures. Distinguish a deleted
    // record (404) from a missing file on a still-live record (500).
    handlers: [
      async (req, { params }) => {
        const asset = await req.payload.db.findOne({
          collection: 'media',
          req,
          select: { id: true },
          where: { filename: { equals: params.filename } },
        })
        if (!asset) throw new APIError('Media not found.', 404)
      },
    ],
    staticDir: process.env.CMS_MEDIA_DIR || 'media',
  },
}
