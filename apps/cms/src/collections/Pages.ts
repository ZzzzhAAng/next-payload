import { isPagePath } from '@repo/types/page'
import type { CollectionConfig } from 'payload'

import { Hero } from '../blocks/Hero'
import { MediaBlock } from '../blocks/MediaBlock'
import { RichTextSection } from '../blocks/RichTextSection'
import { siteBlocks } from '../blocks/SiteBlocks'
import { seoField } from '../fields/content'
import { pagesBySlugEndpoint, pagesByPathEndpoint } from '../endpoints/pages'
import {
  rememberPublishedSlug,
  revalidateDeletedPage,
  revalidatePage,
} from '../utilities/pageRevalidation'

const pageBlocks = [Hero, RichTextSection, MediaBlock, ...siteBlocks]

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    useAsTitle: 'title',
    // Preview relies on the CMS auth cookie being available on the web host
    // (localhost shares cookies across ports). Cross-domain preview is TODO.
    preview: (doc) => {
      const slug = doc.slug

      if (!isPagePath(slug)) {
        return null
      }

      const webURL = (process.env.WEB_URL ?? 'http://localhost:3001').replace(/\/+$/, '')

      return `${webURL}/zh/preview?slug=${encodeURIComponent(slug)}`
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
  endpoints: [pagesBySlugEndpoint, pagesByPathEndpoint],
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
      name: 'titleEn',
      type: 'text',
      label: '英文标题',
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: (value: unknown) =>
        isPagePath(value) || '路径无效，请去掉语言前缀、空路径段、首尾空格或系统保留名称。',
      admin: {
        position: 'sidebar',
        description:
          '例如 about/team，无需语言前缀。最多 200 字符。支持中文、字母、数字、内部空格、连字符、下划线和非开头的句点。首页使用 home。',
      },
    },
    {
      name: 'content',
      type: 'blocks',
      blocks: pageBlocks,
    },
    seoField(),
    {
      name: 'contentEn',
      type: 'blocks',
      label: '英文正文',
      admin: {
        description: '英文标题和正文均填写后才公开译文。缺少译文时英文页展示中文，并禁止索引。',
      },
      blocks: pageBlocks,
    },
    seoField('seoEn'),
  ],
  versions: {
    drafts: true,
  },
}
