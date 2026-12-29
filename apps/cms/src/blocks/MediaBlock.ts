import type { Block } from 'payload'

import { imageMimeTypes } from '../collections/Media'

export const MediaBlock: Block = {
  slug: 'mediaBlock',
  interfaceName: 'MediaBlock',
  fields: [
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { mimeType: { in: imageMimeTypes } },
      required: true,
    },
    {
      name: 'caption',
      type: 'text',
    },
  ],
}
