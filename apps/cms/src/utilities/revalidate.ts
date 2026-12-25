import { getWebURL, hasWebURL } from './web-url'

const REVALIDATE_TIMEOUT_MS = 5_000

/**
 * Ask the web app to invalidate its cached content after this document changes.
 * Revalidation is optional: without WEB_URL and REVALIDATE_SECRET it is skipped.
 */
export const revalidateWeb = async (tags: string[]): Promise<void> => {
  const secret = process.env.REVALIDATE_SECRET

  if (!hasWebURL() || !secret) {
    return
  }

  try {
    const response = await fetch(`${getWebURL()}/api/revalidate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(REVALIDATE_TIMEOUT_MS),
    })

    if (!response.ok) {
      console.warn(`[revalidate] web app responded with ${response.status}`)
    }
  } catch (error) {
    console.warn('[revalidate] failed to notify the web app', error)
  }
}
