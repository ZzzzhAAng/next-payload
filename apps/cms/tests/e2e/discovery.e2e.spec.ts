import { expect, test } from '@playwright/test'

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3001'

test('robots.txt excludes API and preview paths for every crawler group', async ({ request }) => {
  const response = await request.get(`${WEB_URL}/robots.txt`)
  expect(response.status()).toBe(200)
  const text = await response.text()
  expect(text).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m)

  // Check each group independently. A wildcard-only exclusion does not apply to named bots.
  const groups = text
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((group) => group.split(/\r?\n/))
  const agents = [
    '*',
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-Web',
    'PerplexityBot',
    'Google-Extended',
    'CCBot',
  ]
  for (const agent of agents) {
    const group = groups.find((lines) => lines.includes(`User-Agent: ${agent}`))
    expect(group, agent).toEqual(
      expect.arrayContaining([
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /zh/preview',
        'Disallow: /en/preview',
      ]),
    )
  }
})

test('llms.txt uses one absolute Markdown link per list item', async ({ request }) => {
  const response = await request.get(`${WEB_URL}/llms.txt`)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('text/plain')
  const text = await response.text()
  expect(text).toMatch(/^# \S/)

  // An empty CMS may return just the site name. Publishing tests assert both post links.
  const items = text.split(/\r?\n/).filter((line) => /^\s*- /.test(line))
  if (/^## /m.test(text)) expect(items.length).toBeGreaterThan(0)
  for (const item of items) {
    expect(item).toMatch(/^\s*- \[(?:\\.|[^\]\\])+\]\((?:https?:\/\/|mailto:|tel:)[^\s()]+\)$/)
  }
})
