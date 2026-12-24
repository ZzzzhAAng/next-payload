import type { GlobalConfig } from 'payload'

import { navigationDtoEndpoint } from '../endpoints/navigation'
import { revalidateWeb } from '../utilities/revalidate'

const linkFields = [
  {
    type: 'row' as const,
    fields: [
      {
        name: 'label_zh',
        type: 'text' as const,
        required: true,
        label: '名称（中文）',
      },
      {
        name: 'label_en',
        type: 'text' as const,
        required: true,
        label: 'Label (English)',
      },
    ],
  },
  {
    name: 'href',
    type: 'text' as const,
    required: true,
    admin: {
      description: '站内路径不含语言前缀，如 /solutions 或 /news；外链写完整 URL。',
    },
  },
  {
    name: 'external',
    type: 'checkbox' as const,
    defaultValue: false,
  },
]

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: '导航菜单',
  access: {
    read: () => true,
  },
  endpoints: [navigationDtoEndpoint],
  hooks: {
    afterChange: [
      async () => {
        await revalidateWeb(['navigation'])
      },
    ],
  },
  fields: [
    {
      name: 'items',
      type: 'array',
      label: '一级菜单',
      fields: [
        ...linkFields,
        {
          name: 'children',
          type: 'array',
          label: '二级菜单',
          fields: [...linkFields],
        },
      ],
    },
  ],
}
