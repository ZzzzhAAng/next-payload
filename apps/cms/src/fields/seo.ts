import type { Field } from 'payload'

/**
 * SEO metadata fields shared by Pages and Posts.
 *
 * Each locale gets its own group in the collection config (`seo_zh` /
 * `seo_en`), so an empty locale can fall back to the content title in the
 * web app instead of showing the other language's text.
 */
export const seoFields: Field[] = [
  {
    name: 'title',
    type: 'text',
    admin: {
      description: 'Meta title. Falls back to the content title when empty.',
    },
  },
  {
    name: 'description',
    type: 'textarea',
    admin: {
      description: 'Meta description for search results and social previews.',
    },
  },
  {
    name: 'ogImage',
    type: 'upload',
    relationTo: 'media',
    admin: {
      description: 'Open Graph image. Falls back to the cover image in the web app.',
    },
  },
  {
    name: 'canonical',
    type: 'text',
    admin: {
      description: 'Absolute canonical URL. Leave empty to use the page URL.',
    },
  },
  {
    name: 'noindex',
    type: 'checkbox',
    defaultValue: false,
    admin: {
      description: 'Ask search engines not to index this page.',
    },
  },
]
