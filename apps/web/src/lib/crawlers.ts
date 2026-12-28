import type { MetadataRoute } from 'next'

import { locales } from './i18n'

const aiCrawlers = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'PerplexityBot',
  'Google-Extended',
  'CCBot',
]

// Matching a named group skips the wildcard group. Apply the exclusions to each.
const disallow = ['/api/', ...locales.map((locale) => `/${locale}/preview`)]

export const crawlerRules: MetadataRoute.Robots['rules'] = ['*', ...aiCrawlers].map(
  (userAgent) => ({ userAgent, allow: '/', disallow }),
)
