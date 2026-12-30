import { type Language, localizedPath } from '@repo/types/page'
import { discover } from './api'
import { alternateLinks, siteOrigin } from './metadata'

const xml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
const inline = (value: string) => value.replace(/\s+/g, ' ').replace(/[\\[\]<>]/g, '\\$&')

async function directory(origin: string, sitemap: boolean) {
  const lines = sitemap
    ? [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ]
    : [`# ${new URL(origin).hostname}`, '']
  const seen = new Set<string>()
  for await (const { path, titles, updatedAt } of discover()) {
    const languages: Language[] = ['zh', 'en']
    const available = languages.filter((lang) => typeof titles[lang] === 'string')
    const links = Object.entries(alternateLinks(origin, path, available)).map(
      ([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${xml(href)}"/>`,
    )
    for (const lang of available) {
      const url = origin + localizedPath(path, lang)
      if (seen.has(url)) continue
      seen.add(url)
      if (sitemap) {
        lines.push(
          '<url>',
          `<loc>${xml(url)}</loc>`,
          `<lastmod>${new Date(updatedAt).toISOString()}</lastmod>`,
          ...links,
          '</url>',
        )
      } else {
        lines.push(`- [${inline(titles[lang] || path)}](${url}) (${lang})`)
      }
    }
  }
  if (sitemap) lines.push('</urlset>')
  return lines.join('\n') + '\n'
}

export async function discoveryResponse(file: 'sitemap.xml' | 'llms.txt' | 'robots.txt') {
  const sitemap = file === 'sitemap.xml'
  try {
    const origin = siteOrigin()
    if (!origin) throw new Error('Public SITE_URL required')
    const body =
      file === 'robots.txt'
        ? [
            'User-agent: *',
            'Allow: /',
            'Disallow: /api/',
            'Disallow: /preview',
            'Disallow: /zh/preview',
            'Disallow: /en/preview',
            '',
            `Sitemap: ${origin}/sitemap.xml`,
            '',
          ].join('\n')
        : await directory(origin, sitemap)
    return new Response(body, {
      headers: {
        'Content-Type': (sitemap ? 'application/xml' : 'text/plain') + '; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    // A partial sitemap could remove published URLs from search results.
    console.error('[discovery]', error)
    return new Response('Discovery temporarily unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
    })
  }
}
