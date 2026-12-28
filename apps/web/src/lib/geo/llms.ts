import type {
  CategoryDTO,
  Locale,
  LocalizedText,
  MenuItemDTO,
  NavigationDTO,
  PostSummaryDTO,
  SiteSettingsDTO,
} from '@repo/types'

import { locales, localePath } from '../i18n'
import { siteURL } from '../site-url'

type LlmsContent = {
  settings: SiteSettingsDTO
  categories: CategoryDTO[]
  navigation: NavigationDTO
  posts: PostSummaryDTO[]
}

// Keep CMS text on a single line and prevent it from opening Markdown links or HTML.
const text = (value: string) =>
  value.trim().replace(/\s+/g, ' ').replace(/[\\[\]<>*`_~]/g, '\\$&')

export function buildLlmsText({ settings, categories, navigation, posts }: LlmsContent): string {
  const name = settings.siteName.zh || settings.siteName.en || 'SpatialVerse'
  const lines = [`# ${text(name)}`]
  const descriptions = locales.flatMap((locale) => {
    const description = settings.siteDescription[locale]
    return description ? [`> ${text(description)}`] : []
  })
  if (descriptions.length) lines.push('', ...descriptions)

  // Each list item has one Markdown link so parsers can discover both languages.
  const links: string[] = []
  function link(label: string, href: string, indent = '') {
    if (!href.trim() || !label.trim()) return
    const url = URL.parse(href, siteURL())
    if (!url || !['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)) return
    const target = url.href.replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20')
    links.push(`${indent}- [${text(label)}](${target})`)
  }

  function localized(label: LocalizedText, path: string) {
    for (const locale of locales) link(label[locale], localePath(locale, path))
  }

  function section(title: string) {
    if (links.length) lines.push('', `## ${title}`, '', ...links)
    links.length = 0
  }

  for (const category of categories) localized(category.name, `/${category.slug}`)
  section('栏目 / Sections')

  for (const post of posts) {
    localized(post.title, `/${post.category?.slug ?? 'news'}/${post.slug}`)
  }
  section('最新内容 / Latest content')

  function menu(item: MenuItemDTO, locale?: Locale, indent = '') {
    if (!locale && !item.external) {
      for (const lang of locales) menu(item, lang, indent)
      return
    }
    const label = locale ? item.label[locale] : `${item.label.zh} / ${item.label.en}`
    link(label, locale && !item.external ? localePath(locale, item.href) : item.href, indent)
    for (const child of item.children) menu(child, locale, indent + '  ')
  }
  for (const item of navigation.items) menu(item)
  section('导航 / Navigation')

  const { email, phone, socialLinks } = settings
  if (email) link(email, `mailto:${email}`)
  if (phone) link(phone, `tel:${phone.replace(/\s/g, '')}`)
  if (socialLinks.twitter) link('Twitter', socialLinks.twitter)
  if (socialLinks.linkedin) link('LinkedIn', socialLinks.linkedin)
  if (socialLinks.github) link('GitHub', socialLinks.github)
  if (socialLinks.huggingface) link('Hugging Face', socialLinks.huggingface)
  section('联系 / Contact')

  return `${lines.join('\n')}\n`
}
