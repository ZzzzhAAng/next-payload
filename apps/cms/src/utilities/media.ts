import type { Media } from '../payload-types'

export const imageMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']

// Page rendering, article cards and discovery must agree on missing uploads.
export function usableUpload(value: unknown): value is Media & { url: string; mimeType: string } {
  if (
    !value ||
    typeof value !== 'object' ||
    !('mimeType' in value) ||
    typeof value.mimeType !== 'string' ||
    !value.mimeType ||
    !('url' in value) ||
    typeof value.url !== 'string'
  )
    return false
  const url = URL.parse(value.url, 'https://cms.invalid')
  return !!url && /^\/api\/media\/file\/[^/]+$/.test(url.pathname)
}

export function usableImage(value: unknown): value is Media & { url: string; mimeType: string } {
  return usableUpload(value) && imageMimeTypes.includes(value.mimeType)
}
