import { pageTag } from '@repo/types/page'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  PayloadRequest,
} from 'payload'

import type { Page } from '../payload-types'
import { revalidateWeb, revalidationEnabled } from './revalidate'

// previousDoc may be the newest draft, including a slug that was never published.
// Read the live row in the same transaction, independently of the versions table.
export async function publishedSlug(
  req: PayloadRequest,
  id: number,
  collection: 'pages' | 'posts' = 'pages',
) {
  const page = await req.payload.db.findOne<Pick<Page, 'id' | 'slug'>>({
    collection,
    req,
    select: { slug: true },
    where: { id: { equals: id }, _status: { equals: 'published' } },
  })
  return page?.slug
}

export const rememberPublishedSlug: CollectionBeforeChangeHook<Page> = async ({
  context,
  operation,
  originalDoc,
  req,
}) => {
  if (operation === 'update' && originalDoc && revalidationEnabled()) {
    context[`publishedSlug:${originalDoc.id}`] = await publishedSlug(req, originalDoc.id)
  }
}

export const revalidatePage: CollectionAfterChangeHook<Page> = async ({ context, doc, req }) => {
  if (!revalidationEnabled()) return
  const previous = context[`publishedSlug:${doc.id}`]
  const tags = [pageTag(doc.id)]
  if (typeof previous === 'string') tags.push(pageTag(previous))

  if (doc._status === 'published') {
    tags.push(pageTag(doc.slug))
  } else if (!previous || (await publishedSlug(req, doc.id))) {
    // Saving a new draft, or a draft over a live version, leaves the public page unchanged.
    return
  }
  // Rich-text links are embedded in other pages' HTML. Refresh those pages only
  // when the public destination changes, including first publish and withdrawal.
  if (doc._status !== 'published' || previous !== doc.slug) tags.push('pages')
  await revalidateWeb(req, tags)
}

export const revalidateDeletedPage: CollectionAfterDeleteHook<Page> = async ({ doc, id, req }) => {
  if (doc._status === 'published') {
    await revalidateWeb(req, [pageTag(id), pageTag(doc.slug), 'pages'])
  }
}
