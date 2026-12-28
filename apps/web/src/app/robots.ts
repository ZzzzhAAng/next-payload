import type { MetadataRoute } from 'next'

import { crawlerRules } from '@/lib/crawlers'
import { siteURL } from '@/lib/site-url'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: crawlerRules,
    sitemap: `${siteURL()}/sitemap.xml`,
  }
}
