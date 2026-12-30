import { isPageSlug } from '@repo/types/page'
import { APIError, type CollectionConfig } from 'payload'
import { categoryCounts } from '../endpoints/categories'
import { categoryInUse } from '../utilities/categoryReferences'
import { revalidateWeb } from '../utilities/revalidate'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'sortOrder', 'archived'] },
  defaultSort: 'sortOrder',
  access: { read: ({ req }) => (req.user ? true : { archived: { equals: false } }) },
  endpoints: [categoryCounts],
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        if (data.archived === null) data.archived = false
        if (
          data.archived &&
          originalDoc &&
          !originalDoc.archived &&
          (await categoryInUse(req, originalDoc.id, 'live'))
        ) {
          throw new APIError('已发布的文章或文章列表仍在使用该栏目，请调整后再归档。', 409)
        }
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        if (await categoryInUse(req, id, 'all')) {
          throw new APIError('该栏目仍被文章、页面或历史版本引用，请使用归档保留关联。', 409)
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
    {
      name: 'archived',
      label: '归档',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          '归档后从公开栏目和编辑器选项中移除，保留历史引用。恢复相关版本前请先取消归档。',
      },
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, required: true },
  ],
}
