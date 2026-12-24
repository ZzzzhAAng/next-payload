import type { CollectionConfig, Payload } from 'payload'

import { contentBlocks } from '../blocks'
import { postsBySlugEndpoint, postsListEndpoint } from '../endpoints/posts'
import { seoFields } from '../fields/seo'
import type { Category } from '../payload-types'
import { revalidateWeb } from '../utilities/revalidate'

type CategoryValue = null | number | Category | undefined

const categorySlug = async (payload: Payload, value: CategoryValue): Promise<string | null> => {
  if (value == null) {
    return null
  }

  if (typeof value === 'object') {
    return value.slug ?? null
  }

  try {
    const category = await payload.findByID({
      collection: 'categories',
      id: value,
      depth: 0,
      disableErrors: true,
    })

    return category?.slug ?? null
  } catch {
    return null
  }
}

const postRevalidateTags = async (
  payload: Payload,
  doc: { id: number; category?: CategoryValue },
): Promise<string[]> => {
  const tags = ['posts', `post:${doc.id}`]
  const slug = await categorySlug(payload, doc.category)

  if (slug) {
    tags.push(`posts:category:${slug}`)
  }

  return tags
}

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    defaultColumns: ['title_zh', 'category', 'publishedAt', '_status', 'updatedAt'],
    useAsTitle: 'title_zh',
    description: '信息发布：新闻发布 / 行业资讯 / 最新动态。',
    preview: (doc) => {
      const slug = typeof doc.slug === 'string' ? doc.slug : null

      if (!slug) {
        return null
      }

      const webURL = (process.env.WEB_URL ?? 'http://localhost:3001').replace(/\/+$/, '')

      return `${webURL}/zh/preview?type=post&slug=${encodeURIComponent(slug)}`
    },
  },
  access: {
    read: ({ req: { user } }) => {
      if (user) {
        return true
      }

      return {
        _status: {
          equals: 'published',
        },
      }
    },
  },
  defaultSort: '-publishedAt',
  endpoints: [postsBySlugEndpoint, postsListEndpoint],
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (data?._status === 'published' && !data.publishedAt) {
          data.publishedAt = originalDoc?.publishedAt ?? new Date().toISOString()
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const tags = new Set<string>(await postRevalidateTags(req.payload, doc))

        if (previousDoc?.category !== doc.category) {
          for (const tag of await postRevalidateTags(req.payload, previousDoc)) {
            tags.add(tag)
          }
        }

        await revalidateWeb([...tags])
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await revalidateWeb(await postRevalidateTags(req.payload, doc))
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'title_zh',
          type: 'text',
          required: true,
          label: '标题（中文）',
        },
        {
          name: 'title_en',
          type: 'text',
          required: true,
          label: 'Title (English)',
        },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      name: 'excerpt_zh',
      type: 'textarea',
      label: '摘要（中文）',
      admin: {
        description: '列表页与分享卡片使用的短摘要。',
      },
    },
    {
      name: 'excerpt_en',
      type: 'textarea',
      label: 'Excerpt (English)',
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: '封面图',
    },
    {
      name: 'content_zh',
      type: 'blocks',
      label: '正文（中文）',
      blocks: contentBlocks,
    },
    {
      name: 'content_en',
      type: 'blocks',
      label: 'Content (English)',
      blocks: contentBlocks,
    },
    {
      name: 'seo_zh',
      type: 'group',
      label: 'SEO（中文）',
      fields: seoFields,
    },
    {
      name: 'seo_en',
      type: 'group',
      label: 'SEO (English)',
      fields: seoFields,
    },
  ],
  versions: {
    drafts: true,
  },
}
