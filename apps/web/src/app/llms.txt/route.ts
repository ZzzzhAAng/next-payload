import { getCategories, getNavigation, getPosts, getSiteSettings } from '@/lib/api'
import { buildLlmsText } from '@/lib/geo/llms'

export async function GET() {
  const [settings, categories, navigation, posts] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getNavigation(),
    getPosts({ limit: 20 }),
  ])

  return new Response(buildLlmsText({ settings, categories, navigation, posts: posts.docs }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
