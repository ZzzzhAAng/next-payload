import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config.js'

const web = process.env.WEB_URL ?? 'http://localhost:3001'
const slug = `motion-${randomUUID()}`
const url = `${web}/zh/${slug}`
const values = ['99.95%', '1,200+', '8M +', '纯文本', '1.2.3']
const desktop = { width: 1440, height: 900 }
const mobile = { width: 390, height: 844 }

let payload: Payload
let pageId: number

// Exercise homepage blocks without replacing the site's existing home page.
test.beforeAll(async () => {
  payload = await getPayload({ config })
  const fixture = await payload.create({
    collection: 'pages',
    data: {
      slug,
      title_zh: '动效回归',
      title_en: 'Motion tests',
      _status: 'published',
      content_zh: [
        {
          blockType: 'hero',
          heading: 'SpatialVerse',
          subheading: 'Intro.',
          description: 'Intro, with details.',
          primaryCta: { label: 'First action', href: '/news' },
          secondaryCta: { label: 'Second action', href: '/updates' },
        },
        { blockType: 'stats', items: values.map((value, i) => ({ value, label: `Stat ${i}` })) },
        {
          blockType: 'cardGrid',
          layout: 'orbit',
          heading: 'Solutions',
          link: { label: 'All solutions', href: '/solutions' },
          cards: Array.from({ length: 5 }, (_, i) => ({ title: `Card ${i}`, href: `/item-${i}` })),
        },
      ],
    },
  })
  pageId = fixture.id
})

test.afterAll(async () => {
  if (pageId) await payload.delete({ collection: 'pages', id: pageId })
})

async function checkStatic(page: Page) {
  const hero = page.locator('main section').first()
  await expect(hero.getByRole('heading')).toHaveCount(1)
  await expect(hero.getByText('Intro.', { exact: true })).toBeHidden()
  await expect(hero.getByText('Intro, with details.')).toBeVisible()
  await expect(hero.locator('a')).toHaveCount(2)
  expect(await hero.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(
    page.viewportSize()!.height,
  )
  for (const link of await hero.locator('a').all()) {
    await expect(link).toBeInViewport()
    await link.click({ trial: true })
  }

  const orbit = page.locator('main section').filter({ hasText: 'All solutions' })
  await expect(orbit.getByRole('link')).toHaveCount(6)
  await expect(orbit.locator('a[href="/zh/solutions"]')).toHaveCount(1)
  const cards = orbit.getByRole('listitem')
  await expect(cards).toHaveCount(5)
  await expect(cards.first()).toHaveCSS('transform', 'none')
  const boxes = await cards.evaluateAll((items) =>
    items.map((el) => el.getBoundingClientRect().toJSON()),
  )
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(
        true,
      )
    }
  }
}

for (const mode of ['mobile', 'reduced motion', 'no JavaScript']) {
  test.describe(mode, () => {
    test.use({
      viewport: mode === 'mobile' ? mobile : desktop,
      reducedMotion: mode === 'reduced motion' ? 'reduce' : 'no-preference',
      javaScriptEnabled: mode !== 'no JavaScript',
    })
    test('keeps both actions and a single non-overlapping grid', async ({ page }) => {
      await page.goto(url)
      await checkStatic(page)
    })
  })
}

test('desktop scroll animates the hero and cards and restores the grid on media changes', async ({
  page,
}) => {
  await page.setViewportSize(desktop)
  await page.goto(url)
  const hero = page.locator('main section').first()
  const action = hero.getByText('First action')
  const card = page.locator('main li').first()
  await expect(hero).toHaveCSS('height', '1800px')
  await expect(hero.getByText('Intro.', { exact: true })).toBeVisible()
  await expect(card).not.toHaveCSS('transform', 'none')
  const start = await card.evaluate((el) => getComputedStyle(el).transform)
  await page.evaluate(() => window.scrollTo(0, innerHeight * 0.85))
  await action.click({ trial: true })
  await expect(card).not.toHaveCSS('transform', start)

  await page.evaluate(() => window.scrollTo(0, 0))
  await page.setViewportSize(mobile)
  await checkStatic(page)
  await page.setViewportSize(desktop)
  await expect(hero).toHaveCSS('height', '1800px')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await checkStatic(page)
})

test('counters animate only valid numbers and finish with the exact CMS strings', async ({
  page,
}) => {
  await page.setViewportSize(desktop)
  await page.goto(url)
  await expect(page.locator('main section').first()).toHaveCSS('height', '1800px')
  const stats = page.locator('main section').nth(1).locator('span')
  await stats.first().scrollIntoViewIfNeeded()
  await expect(stats.first()).not.toHaveText(values[0])
  await expect(stats.nth(3)).toHaveText(values[3])
  await expect(stats.nth(4)).toHaveText(values[4])
  await expect.poll(() => stats.allTextContents()).toEqual(values)
})
