import { revalidateTag } from 'next/cache'
import type { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET

  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ message: 'Unauthorized' }, { status: 401 })
  }

  let tags: unknown

  try {
    const body: unknown = await request.json()

    if (typeof body === 'object' && body !== null && 'tags' in body) {
      tags = body.tags
    }
  } catch {
    return Response.json({ message: 'Invalid JSON body' }, { status: 400 })
  }

  const validTags = Array.isArray(tags)
    ? tags.filter((tag): tag is string => typeof tag === 'string' && tag.length > 0)
    : []

  if (validTags.length === 0) {
    return Response.json({ message: 'No tags provided' }, { status: 400 })
  }

  for (const tag of validTags) {
    // `'max'` serves stale content while revalidating (see Next 16 docs);
    // a CMS webhook needs the next request to block and read fresh data.
    revalidateTag(tag, { expire: 0 })
  }

  return Response.json({ revalidated: validTags })
}
