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
      async () => {
        await revalidateWeb(['site-settings'])
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'siteName_zh',
          type: 'text',
          required: true,
          label: '站点名称（中文）',
        },
        {
          name: 'siteName_en',
          type: 'text',
          required: true,
          label: 'Site name (English)',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'siteDescription_zh',
          type: 'textarea',
          label: '站点描述（中文）',
        },
        {
          name: 'siteDescription_en',
          type: 'textarea',
          label: 'Site description (English)',
        },
      ],
    },
    {
      name: 'logoUrl',
      type: 'text',
      label: 'Logo URL',
      admin: {
        description: 'Absolute URL of the logo (currently the existing CDN asset).',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'email',
          type: 'text',
        },
        {
          name: 'phone',
          type: 'text',
        },
      ],
    },
    {
      name: 'socialLinks',
      type: 'group',
      label: '社交链接',
      fields: [
        { name: 'twitter', type: 'text' },
        { name: 'linkedin', type: 'text' },
        { name: 'github', type: 'text' },
        { name: 'huggingface', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'footerCopyright_zh',
          type: 'textarea',
          label: '页脚版权文案（中文）',
        },
        {
          name: 'footerCopyright_en',
          type: 'textarea',
          label: 'Footer copyright (English)',
        },
      ],
    },
  ],
}
