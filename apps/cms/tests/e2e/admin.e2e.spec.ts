import { test, expect, Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page
  let account: Awaited<ReturnType<typeof seedTestUser>> | undefined

  test.beforeAll(async ({ browser, baseURL }) => {
    account = await seedTestUser()
    page = await browser.newPage({ baseURL })
    await login({ page, user: account.user })
  })

  test.afterAll(async () => {
    try {
      await page?.close()
    } finally {
      await account?.cleanup()
    }
  })

  test('can navigate to dashboard', async () => {
    await page.goto('/admin')
    await expect(page).toHaveURL('/admin')
    const dashboardArtifact = page.locator('span[title="Dashboard"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async ({ baseURL }) => {
    await page.goto('/admin/collections/users')
    // Payload can add pagination parameters during hydration.
    await expect(page).toHaveURL(
      (url) => url.origin === baseURL && url.pathname === '/admin/collections/users',
    )
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('/admin/collections/users/create')
    await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })

  test('can open the category, article and site settings editors', async () => {
    await page.goto('/admin/collections/categories/create')
    await expect(page.locator('input[name="slug"]')).toBeVisible()
    await page.goto('/admin/collections/posts/create')
    await expect(page.locator('input[name="title"]')).toBeVisible()
    await expect(page.locator('#field-category')).toBeVisible()
    const editors = page.locator('[contenteditable="true"][role="textbox"]')
    await expect(editors).toHaveCount(2)
    await expect(editors.first()).toBeEditable()
    await expect(editors.last()).toBeEditable()
    await expect(page.locator('input[name="titleEn"]')).toBeVisible()
    await expect(page.getByRole('heading', { name: '中文 SEO 与分享' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '英文 SEO 与分享' })).toBeVisible()
    await page.goto('/admin/collections/pages/create')
    await expect(page.locator('input[name="titleEn"]')).toBeVisible()
    await expect(page.getByText('英文正文', { exact: true }).first()).toBeVisible()
    await page.goto('/admin/globals/site-settings')
    await expect(page.locator('input[name="siteName"]')).toBeVisible()
    await expect(page.locator('input[name="siteNameEn"]')).toBeVisible()
    await expect(page.locator('input[name="copyright"]')).toBeVisible()
  })
})
