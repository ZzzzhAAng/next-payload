import type { MetadataRoute } from 'next'

import { siteURL } from '@/lib/seo'

/**
 * Crawler policy (PLAN.md §7.4): index the public site, welcome AI crawlers
 * (GEO), keep previews and the API out of the index.
 */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'PerplexityBot',
  'Google-Extended',
  'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/zh/preview', '/en/preview'],
      },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: '/' })),
    ],
    sitemap: `${siteURL()}/sitemap.xml`,
  }
}
