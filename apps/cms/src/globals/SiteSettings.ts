import type { GlobalConfig } from 'payload'

import { siteSettingsDTOEndpoint } from '../endpoints/siteSettings'
import { imageField, linkFields } from '../fields/content'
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
    { name: 'siteNameEn', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'descriptionEn', type: 'textarea' },
    imageField('logo'),
    imageField('shareImage'),
    {
      name: 'navigation',
      type: 'array',
      label: '主导航',
      fields: [
        ...linkFields(true),
        { name: 'children', type: 'array', label: '二级菜单', fields: linkFields(true) },
      ],
    },
    { name: 'footerLinks', type: 'array', label: '页脚链接', fields: linkFields(true) },
    { name: 'copyright', type: 'text' },
    { name: 'email', type: 'email' },
    { name: 'phone', type: 'text' },
    { name: 'address', type: 'text' },
    { name: 'addressEn', type: 'text' },
    { name: 'copyrightEn', type: 'text' },
    { name: 'socialLinks', type: 'array', label: '社交媒体', fields: linkFields(true) },
  ],
}
