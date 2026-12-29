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
    await header.locator(':scope > details > summary').click()
    await header.getByRole('link', { name: '联系我们' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await header.getByRole('link', { name: 'EN', exact: true }).click()
    await expect(page).toHaveURL(`${web}/en?tag=a&tag=b`)
  })
}

test.describe('Mobile research navigation', () => {
  test.use({ hasTouch: true })

  for (const locale of ['zh', 'en'] as const) {
    test(`keeps the research link and exposes all three sections in ${locale}`, async ({ page }) => {
      const zh = locale === 'zh'
      await page.setViewportSize({ width: zh ? 390 : 320, height: 720 })
      await page.goto(`${web}/${locale}`)
      const menu = page.locator('header > details')
      const trigger = menu.locator(':scope > summary')
      const toggle = menu.getByLabel(zh ? '研究与洞察子菜单' : 'Research submenu')
      const research = menu.getByRole('link', { name: zh ? '研究与洞察' : 'Research', exact: true })
      const sections = [
        ['news', zh ? '新闻发布' : 'News'],
        ['insights', zh ? '行业资讯' : 'Insights'],
        ['updates', zh ? '最新动态' : 'Updates'],
      ]

      await trigger.tap()
      await expect(research).toHaveAttribute('href', `/${locale}/coohomcloud/CoreCompetency/Paper`)
      await research.focus()
      await page.keyboard.press('Tab')
      await expect(toggle).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await expect(menu.getByRole('link', { name: sections[0][1], exact: true })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(toggle).toBeFocused()

      for (const [slug, name] of sections) {
        const link = menu.getByRole('link', { name, exact: true })
        await expect(link).toBeHidden()
        await toggle.tap()
        await expect(link).toHaveAttribute('href', `/${locale}/${slug}`)
        await link.tap()
        await expect(page).toHaveURL(`${web}/${locale}/${slug}`)
        await expect(research).toBeHidden()
        await trigger.tap()
      }
      await research.tap()
      await expect(page).toHaveURL(`${web}/${locale}/coohomcloud/CoreCompetency/Paper`)
    })
  }
})

test('solution anchors land below the header and reduced motion stops the demos', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${web}/zh/coohomcloud/Solutions/AIGC`)
  const chapters = page.locator('main [id^="sol-"]')
  await expect(chapters).toHaveCount(5)
  await page.locator('footer a[href$="#sol-2"]').click()
  const third = chapters.nth(2)
  await expect(page).toHaveURL(/#sol-2$/)
  await expect.poll(async () => Math.round((await third.boundingBox())!.y)).toBe(78)
  await expect(third.locator('video')).toHaveJSProperty('paused', false)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(third.locator('video')).toHaveJSProperty('paused', true)
})

test('dataset filters share a download list and carry the selection into a draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${web}/zh/coohomcloud/CoreCompetency/Data`)
  const main = page.locator('main')
  const drawer = page.getByRole('dialog', { name: '我的下载' })
  await main.getByRole('button', { name: '3D 数据集' }).click()
  await expect(main.locator('[aria-pressed][aria-haspopup]')).toHaveCount(9)
  await main.getByRole('button', { name: '冰箱' }).click()
  await expect(drawer).toBeVisible()
  await page.keyboard.press('Escape')
  await main.getByRole('button', { name: '2D 数据集' }).click()
  await expect(main.locator('[aria-pressed][aria-haspopup]')).toHaveCount(1)
  await main.getByRole('button', { name: '室内漫游随机轨迹合成数据集' }).click()
  await expect(drawer.getByRole('listitem')).toHaveCount(2)
  await drawer.getByRole('link', { name: '申请下载示例数据集' }).click()
  const request = page.getByRole('dialog', { name: '数据集下载申请' })
  await expect(request).toContainText('冰箱 · 室内漫游随机轨迹合成数据集')
  await page.keyboard.press('Escape')
  await drawer.getByRole('button', { name: '移除 冰箱' }).click()
  await expect(drawer.getByRole('listitem')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(main.getByRole('button', { name: /免费下载/ })).toContainText('1')
})

test('research lists publications by year with links to the paper, code and data', async ({
  page,
}) => {
  await page.goto(`${web}/en/coohomcloud/CoreCompetency/Paper`)
  await expect(page.locator('main article')).toHaveCount(10)
  await expect(page.locator('main h2').filter({ hasText: /^\d{4}$/ })).toHaveText([
    '2026',
    '2025',
    '2023',
    '2020',
    '2018',
  ])
  const card = page.locator('main article').filter({ hasText: 'SpatialLM:' })
  for (const name of ['Paper', 'GitHub', 'Datasets']) {
    await expect(card.getByRole('link', { name: new RegExp(name) })).toHaveAttribute(
      'href',
      /^https:\/\//,
    )
  }
})

test('about panels support keyboard focus and a narrow viewport', async ({ page }) => {
  await page.goto(`${web}/zh/coohomcloud/About`)
  const panels = page.locator('main button[aria-expanded]')
  await expect(panels).toHaveCount(4)
  await panels.nth(2).focus()
  await expect(panels.nth(2)).toHaveAttribute('aria-expanded', 'true')
  await expect(panels.first()).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: 320, height: 740 })
  await panels.last().click()
  await expect(panels.last()).toHaveAttribute('aria-expanded', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
