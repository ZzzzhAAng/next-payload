import type { SiteSettingsDTO } from '@repo/types'
import { languageTag, localizedPath, postsPath, type Language } from '@repo/types/page'
import { presentation, siteOrigin, type Content } from '@/lib/metadata'

type Props = { settings: SiteSettingsDTO; lang: Language; path: string; content: Content }

export function StructuredData({ settings, lang, path, content }: Props) {
  const origin = siteOrigin()
  if (!origin || content.seo?.noIndex) return null
  const name = settings.siteName || 'next-payload'
  const home = origin + '/' + lang
  const url = origin + localizedPath(path, lang)
  const { image, description } = presentation(settings, content)
  const inLanguage = languageTag(lang)
  const publisher = { '@id': origin + '/#organization' }
  const crumbs = [{ name, item: home }]
  if (content.category) {
    crumbs.push({
      name: lang === 'en' ? 'All articles' : '全部文章',
      item: origin + postsPath(undefined, lang),
    })
    crumbs.push({
      name: content.category.title,
      item: origin + postsPath(content.category.slug, lang),
    })
  }
  if (path !== '/') crumbs.push({ name: content.title, item: url })
  const graph = [
    { '@type': 'Organization', ...publisher, name, url: origin, logo: settings.logo?.url },
    {
      '@type': 'WebSite',
      '@id': home + '#website',
      url: home,
      name,
      description: settings.description || undefined,
      inLanguage,
      publisher,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        ...crumb,
      })),
    },
    ...('publishedAt' in content
      ? [
          {
            '@type': 'Article',
            '@id': url + '#article',
            url,
            headline: content.title,
            description,
            datePublished: content.publishedAt || undefined,
            image: image?.url,
            inLanguage,
            publisher,
            mainEntityOfPage: url,
          },
        ]
      : []),
  ]
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(
    /</g,
    '\\u003c',
  )
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
