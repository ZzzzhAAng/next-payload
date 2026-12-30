import { isPageSlug } from '@repo/types/page'
import { APIError, type CollectionConfig } from 'payload'
import { categoryCounts, categoryInUse } from '../endpoints/categories'
import { revalidateWeb } from '../utilities/revalidate'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'sortOrder'] },
  defaultSort: 'sortOrder',
  access: { read: () => true },
  endpoints: [categoryCounts],
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        if (await categoryInUse(req, id)) {
          throw new APIError('该栏目仍被文章或文章列表区块引用，请先调整关联内容。', 409)
        }
      },
    ],
    afterChange: [
      async ({ req }) => {
        await revalidateWeb(req, ['posts', 'pages'])
      },
    ],
    afterDelete: [
      async ({ req }) => {
        await revalidateWeb(req, ['posts', 'pages'])
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'titleEn', type: 'text', label: '英文标题' },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: (value: unknown) => isPageSlug(value) || '请填写有效的单段栏目地址。',
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, required: true },
  ],
}
