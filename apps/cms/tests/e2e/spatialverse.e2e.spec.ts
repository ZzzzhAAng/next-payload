import { expect, test } from '@playwright/test'
import type { PageDTO } from '@repo/types'

const web = process.env.WEB_URL ?? 'http://localhost:3001'
const api = process.env.PAYLOAD_API_URL ?? 'http://localhost:3000/api'

// The generic block tests have their own fixture. This suite also exercises the real
// home composition when the SpatialVerse seed is present, without replacing CMS content.
test.beforeEach(async ({ request }) => {
  const response = await request.get(`${api}/pages/slug/home`)
  test.skip(response.status() === 404, 'No published homepage')
  expect(response.ok()).toBe(true)
  const home: PageDTO = await response.json()
  const hero = home.content.zh[0]
  test.skip(
    hero?.blockType !== 'hero' || hero.heading !== 'SpatialVerse' || !hero.image,
    'Requires the illustrated SpatialVerse homepage',
  )
})

test('full-width artwork gives way to the actions, solutions, statistics and carousel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${web}/zh`)
  const sections = page.locator('main section')
  const hero = sections.first()
  const solutions = sections.nth(1)
  const cards = solutions.locator('[data-ring] li')
  await expect(page.locator('main h1')).toHaveCount(1)
  await expect(cards).toHaveCount(5)
  const artwork = hero.locator('img')
  await expect.poll(async () => (await artwork.boundingBox())?.width).toBeGreaterThan(1350)
  await page.evaluate(() => window.scrollTo(0, innerHeight * 0.9))
  await expect.poll(async () => (await artwork.boundingBox())?.width).toBeLessThan(750)
  await expect(hero.locator('a')).toHaveCount(2)
  for (const link of await hero.locator('a').all()) await link.click({ trial: true })

  await page.evaluate(() => window.scrollTo(0, innerHeight * 2))
  await page.mouse.move(720, 500)
  const first = cards.first()
  await first.hover()
  await expect(solutions.locator('[data-ring] p')).toHaveText(await first.locator('h3').innerText())
  await expect(sections.nth(2).locator('span')).toHaveCount(4)

  const research = sections.nth(3)
  await research.scrollIntoViewIfNeeded()
  const paper = research.locator('article').first()
  const left = (await paper.boundingBox())!.x
  await research.getByRole('button', { name: '下一页' }).click()
  await expect.poll(async () => (await paper.boundingBox())!.x).toBeLessThan(left - 500)
})

for (const width of [320, 390]) {
  test(`mobile menu, contact and locale switch at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(`${web}/zh?tag=a&tag=b`)
    const header = page.locator('header')
    await expect(page.locator('main [data-ring] li')).toHaveCount(5)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const actions = page.locator('main section').first().locator('a')
    await expect(actions).toHaveCount(2)
    for (const action of await actions.all()) await expect(action).toBeInViewport()
    await header.locator('summary').click()
    await header.getByRole('link', { name: '联系我们' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await header.getByRole('link', { name: 'EN', exact: true }).click()
    await expect(page).toHaveURL(`${web}/en?tag=a&tag=b`)
  })
}
