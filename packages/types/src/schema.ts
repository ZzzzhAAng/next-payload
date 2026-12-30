import { z } from 'zod'
import { isPagePath, isPageSlug, isSiteLink, pagePath, postPath } from './page'

const id = z.int().positive()
const date = z.iso.datetime({ offset: true })
const text = z.string()
const optionalText = text.nullable()
const slug = text.refine(isPageSlug)
// Unfinished drafts can have empty labels, links and media.
const href = text.refine((value) => value === '' || isSiteLink(value))
const language = z.enum(['zh', 'en'])

export const mediaSchema = z.object({
  url: text.refine((value) => {
    const url = URL.parse(value)
    return (
      !!url &&
      ['http:', 'https:'].includes(url.protocol) &&
      /^\/api\/media\/file\/[^/]+$/.test(url.pathname)
    )
  }),
  alt: text,
  width: id.nullable(),
  height: id.nullable(),
})
const image = mediaSchema.nullable()
export const seoSchema = z.object({
  title: optionalText,
  description: optionalText,
  image,
  noIndex: z.boolean(),
})
export const linkSchema = z.object({ label: text, href })
export const menuItemSchema = linkSchema.extend({ children: z.array(linkSchema) })
export const settingsSchema = z.object({
  siteName: optionalText,
  description: optionalText.optional(),
  logo: image.optional(),
  shareImage: image.optional(),
  navigation: z.array(menuItemSchema).optional(),
  footerLinks: z.array(linkSchema).optional(),
  copyright: optionalText.optional(),
  email: optionalText.optional(),
  phone: optionalText.optional(),
  address: optionalText.optional(),
  socialLinks: z.array(linkSchema).optional(),
})
export const categorySchema = z.object({ id, title: text, slug })
export const countsSchema = z.array(categorySchema.extend({ count: z.int().nonnegative() }))

export const blockSchema = z.discriminatedUnion('blockType', [
  z.object({ blockType: z.literal('hero'), heading: text, subheading: optionalText, image }),
  z.object({ blockType: z.literal('richTextSection'), html: text }),
  z.object({ blockType: z.literal('mediaBlock'), media: image, caption: optionalText }),
  z.object({ blockType: z.literal('video'), heading: text, src: href, poster: image }),
  z.object({
    blockType: z.literal('cardGrid'),
    heading: text,
    cards: z.array(z.object({ title: text, description: text, image, href: href.nullable() })),
  }),
  z.object({
    blockType: z.literal('stats'),
    heading: text,
    items: z.array(z.object({ label: text, value: text })),
  }),
  z.object({
    blockType: z.literal('callToAction'),
    heading: text,
    description: text,
    link: linkSchema,
  }),
  z.object({
    blockType: z.literal('postList'),
    heading: text,
    category: categorySchema.nullable(),
    limit: id.max(12),
  }),
  z.object({ blockType: z.literal('contactForm'), heading: text, recipient: text }),
  z.object({
    blockType: z.literal('faq'),
    heading: text,
    items: z.array(z.object({ question: text, answer: text })),
  }),
])

// The previous CMS had neither locale field and only served Chinese. Never
// guess a language for a partially upgraded or otherwise malformed response.
function legacyContent(input: unknown) {
  if (
    !input ||
    typeof input !== 'object' ||
    'contentLanguage' in input ||
    'indexableLanguages' in input
  )
    return input
  const published = '_status' in input && input._status === 'published'
  const canIndex =
    'seo' in input &&
    typeof input.seo === 'object' &&
    input.seo &&
    'noIndex' in input.seo &&
    input.seo.noIndex === false
  return {
    ...input,
    contentLanguage: 'zh',
    indexableLanguages: published && canIndex ? ['zh'] : [],
  }
}
const documentFields = {
  id,
  title: text,
  slug: text,
  _status: z.enum(['draft', 'published']),
  seo: seoSchema,
  contentLanguage: language,
  indexableLanguages: z
    .array(language)
    .max(2)
    .refine((langs) => new Set(langs).size === langs.length),
}
export const pageSchema = z.preprocess(
  legacyContent,
  z.object({ ...documentFields, content: z.array(blockSchema) }),
)
const cardFields = { excerpt: optionalText, cover: image, publishedAt: date.nullable() }
export const postSchema = z.preprocess(
  legacyContent,
  z.object({
    ...documentFields,
    ...cardFields,
    category: categorySchema.nullable(),
    html: text,
  }),
)
export const listSchema = z.object({
  docs: z.array(z.object({ id, title: text, slug, category: categorySchema, ...cardFields })),
  page: id,
  totalPages: z.int().nonnegative(),
  totalDocs: z.int().nonnegative(),
})

function validPath(path: string) {
  try {
    const parts = path.slice(1).split('/').map(decodeURIComponent)
    if (parts[0] === 'posts')
      return (
        parts.length === 3 &&
        isPageSlug(parts[1]) &&
        isPageSlug(parts[2]) &&
        path === postPath(parts[1], parts[2])
      )
    const value = parts.join('/')
    return path === '/' || (isPagePath(value) && path === pagePath(value))
  } catch {
    return false
  }
}

export const discoverySchema = z.object({
  entries: z.array(
    z.object({
      path: text.refine(validPath),
      updatedAt: date,
      titles: z
        .object({ zh: text.optional(), en: text.optional() })
        .refine((t) => !!(t.zh?.trim() || t.en?.trim())),
    }),
  ),
  next: id.nullable(),
})
const revision = text.min(1).max(64)
export const revisionsSchema = z.object({
  version: z.literal(1),
  pages: revision,
  posts: revision,
  settings: revision,
})
