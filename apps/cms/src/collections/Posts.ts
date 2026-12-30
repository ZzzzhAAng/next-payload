import { isPageSlug } from '@repo/types/page'
import type { CollectionConfig } from 'payload'
import { richTextField } from '../blocks/RichTextSection'
import { postDetail, postList, postPreview } from '../endpoints/posts'
import { imageField, seoField } from '../fields/content'
import { requireActiveCategories } from '../utilities/categoryReferences'
import { lockUploads } from '../utilities/mediaReferences'
import { publishedSlug } from '../utilities/pageRevalidation'
import { revalidateWeb } from '../utilities/revalidate'

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', '_status', 'publishedAt', 'sortOrder'],
    preview: ({ id }) => {
      if (!id) return null
      const web = (process.env.WEB_URL || 'http://localhost:3001').replace(/\/+$/, '')
      return `${web}/zh/preview?type=post&id=${id}`
    },
  },
  versions: { drafts: true },
  access: { read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }) },
  endpoints: [postList, postDetail, postPreview],
  forceSelect: { _status: true, slug: true },
  defaultSort: '-publishedAt',
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, context, req }) => {
        await lockUploads(req, [data.body, data.bodyEn])
        if ((data._status ?? originalDoc?._status) === 'published') {
          await requireActiveCategories(req, [data.category ?? originalDoc?.category])
        }
        if (data._status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        if (originalDoc) {
          context[`livePost:${originalDoc.id}`] = await publishedSlug(req, originalDoc.id, 'posts')
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, req, context }) => {
        // A draft over a published article still has a live row. Withdrawal does not.
        if (
          doc._status !== 'published' &&
          (!context[`livePost:${doc.id}`] || (await publishedSlug(req, doc.id, 'posts')))
        )
          return
        await revalidateWeb(req, ['posts'])
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        if (doc._status === 'published') await revalidateWeb(req, ['posts'])
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'titleEn',
      type: 'text',
      label: '英文标题',
      admin: { description: '英文标题和正文均填写后才公开译文。中英文共用一次发布。' },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: (value: unknown) => isPageSlug(value) || '请填写唯一的单段地址，避开系统保留路径。',
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: { archived: { equals: false } },
      required: true,
      index: true,
    },
    imageField('cover'),
    { name: 'excerpt', type: 'textarea' },
    richTextField('body'),
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: '首次发布时自动填写。用于展示与排序，发布时间由发布操作决定。',
      },
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      required: true,
      admin: { description: '数字较小的文章靠前，同序时按发布时间倒序。' },
    },
    seoField(),
    { name: 'excerptEn', type: 'textarea', label: '英文摘要' },
    richTextField('bodyEn', false),
    seoField('seoEn'),
  ],
}
