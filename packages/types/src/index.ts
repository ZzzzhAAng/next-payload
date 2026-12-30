import type { z } from 'zod'
import type * as schema from './schema'

/**
 * Public JSON returned by the CMS. Infer the output of the Web parsers so
 * the TypeScript and runtime contracts cannot drift. Keep Payload out of here.
 */
export type MediaDTO = z.infer<typeof schema.mediaSchema>
export type LinkDTO = z.infer<typeof schema.linkSchema>
export type MenuItemDTO = z.infer<typeof schema.menuItemSchema>
export type SEODTO = z.infer<typeof schema.seoSchema>
export type SiteSettingsDTO = z.infer<typeof schema.settingsSchema>
export type CategoryDTO = z.infer<typeof schema.categorySchema>
export type CategoryCountDTO = z.infer<typeof schema.countsSchema>[number]

export type BlockDTO = z.infer<typeof schema.blockSchema>
export type BlockType = BlockDTO['blockType']
export type HeroBlockDTO = Extract<BlockDTO, { blockType: 'hero' }>
export type RichTextSectionBlockDTO = Extract<BlockDTO, { blockType: 'richTextSection' }>
export type MediaBlockDTO = Extract<BlockDTO, { blockType: 'mediaBlock' }>

export type PageDTO = z.infer<typeof schema.pageSchema>
export type PageStatus = PageDTO['_status']
export type LocalizedContent = Pick<PageDTO, 'contentLanguage' | 'indexableLanguages'>
export type PostDTO = z.infer<typeof schema.postSchema>
export type PostListDTO = z.infer<typeof schema.listSchema>
export type PostCardDTO = PostListDTO['docs'][number]
export type DiscoveryBatch = z.infer<typeof schema.discoverySchema>
export type DiscoveryEntry = DiscoveryBatch['entries'][number]
export type ContentRevisions = z.infer<typeof schema.revisionsSchema>
