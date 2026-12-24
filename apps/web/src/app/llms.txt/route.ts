import type { MenuItemDTO } from '@repo/types'

import { getCategories, getNavigation, getPosts, getSiteSettings } from '@/lib/api'
import { localePath } from '@/lib/i18n'
import { absoluteURL } from '@/lib/seo'

/** Both language URLs for a locale-free site path, `zh | en`. */
const both = (path: string): string =>
  [absoluteURL(localePath('zh', path)), absoluteURL(localePath('en', path))].join(' | ')

/**
 * GEO entry point: a plain-text summary of the site for LLM crawlers, built
 * from the same CMS data as the pages (no hard-coded content).
 */
export async function GET() {
  const [settings, categories, navigation, posts] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getNavigation(),
    getPosts({ limit: 20 }),
  ])

  const lines: string[] = []
  const name = settings.siteName.zh || settings.siteName.en || 'SpatialVerse'

  lines.push(`# ${name}`, '')

  for (const description of [settings.siteDescription.zh, settings.siteDescription.en]) {
    if (description) {
      lines.push(`> ${description}`)
    }
  }

  lines.push('')

  lines.push('## 栏目 / Sections', '')

  for (const category of categories) {
    lines.push(
      `- ${category.name.zh} / ${category.name.en}: ${both(`/${category.slug}`)}`,
    )
  }

  lines.push('')
  lines.push('## 最新内容 / Latest content', '')

  for (const post of posts.docs) {
    const category = post.category?.slug ?? 'news'
    lines.push(
      `- ${post.title.zh} / ${post.title.en}: ${both(`/${category}/${post.slug}`)}`,
    )
  }

  lines.push('')
  lines.push('## 导航 / Navigation', '')

  const addMenu = (items: MenuItemDTO[], depth: number) => {
    for (const item of items) {
      const indent = '  '.repeat(depth)
      const href = item.external ? item.href : both(item.href)
      lines.push(`${indent}- ${item.label.zh} / ${item.label.en}: ${href}`)
      addMenu(item.children, depth + 1)
    }
  }

  addMenu(navigation.items, 0)

  lines.push('')
  lines.push('## 联系 / Contact', '')

  if (settings.email) {
    lines.push(`- Email: ${settings.email}`)
  }
  if (settings.phone) {
    lines.push(`- Phone: ${settings.phone}`)
  }
  if (settings.socialLinks.twitter) {
    lines.push(`- Twitter: ${settings.socialLinks.twitter}`)
  }
  if (settings.socialLinks.linkedin) {
    lines.push(`- LinkedIn: ${settings.socialLinks.linkedin}`)
  }
  if (settings.socialLinks.github) {
    lines.push(`- GitHub: ${settings.socialLinks.github}`)
  }
  if (settings.socialLinks.huggingface) {
    lines.push(`- Hugging Face: ${settings.socialLinks.huggingface}`)
  }

  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
