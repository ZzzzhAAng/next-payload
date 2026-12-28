import type { GlobalConfig } from 'payload'

import { siteSettingsDTOEndpoint } from '../endpoints/siteSettings'
import { revalidateWeb } from '../utilities/revalidate'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  access: {
    read: () => true,
  },
  endpoints: [siteSettingsDTOEndpoint],
  hooks: {
    afterChange: [
      async ({ req }) => {
        await revalidateWeb(req, ['site-settings'])
      },
    ],
  },
  fields: [
    {
      name: 'siteName',
      type: 'text',
      required: true,
    },
  ],
}
