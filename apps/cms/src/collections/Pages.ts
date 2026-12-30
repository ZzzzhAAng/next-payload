import { isPageSlug } from '@repo/types/page'
import type { CollectionConfig } from 'payload'

import { Hero } from '../blocks/Hero'
import { MediaBlock } from '../blocks/MediaBlock'
import { RichTextSection } from '../blocks/RichTextSection'
import { siteBlocks } from '../blocks/SiteBlocks'
import { seoField } from '../fields/content'
import { pagesBySlugEndpoint } from '../endpoints/pages'
import {
  rememberPublishedSlug,
  revalidateDeletedPage,
  revalidatePage,
} from '../utilities/pageRevalidation'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    useAsTitle: 'title',
    // Preview relies on the CMS auth cookie being available on the web host
    // (localhost shares cookies across ports). Cross-domain preview is TODO.
    preview: (doc) => {
      const slug = doc.slug

      if (!isPageSlug(slug)) {
        return null
      }

      const webURL = (process.env.WEB_URL ?? 'http://localhost:3001').replace(/\/+$/, '')

      return `${webURL}/preview?slug=${encodeURIComponent(slug)}`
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
  defaultSort: '-updatedAt',
  endpoints: [pagesBySlugEndpoint],
  forceSelect: { slug: true, _status: true },
  hooks: {
    beforeChange: [rememberPublishedSlug],
    afterChange: [revalidatePage],
    afterDelete: [revalidateDeletedPage],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: (value: unknown) =>
        isPageSlug(value) ||
        '请输入有效的单段路径，不能使用斜杠、首尾空格或系统保留名称（如 preview、api）。',
      admin: {
        position: 'sidebar',
        description:
          '最多 200 字符。支持中文、字母、数字、内部空格、连字符、下划线和非开头的句点。首页使用 home。',
      },
    },
    {
      name: 'content',
      type: 'blocks',
      blocks: [Hero, RichTextSection, MediaBlock, ...siteBlocks],
    },
    seoField(),
  ],
  versions: {
    drafts: true,
  },
}
