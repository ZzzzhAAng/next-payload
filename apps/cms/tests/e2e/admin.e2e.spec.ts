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

  test('can navigate to list view', async () => {
    await page.goto('/admin/collections/users')
    await expect(page).toHaveURL('/admin/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('/admin/collections/users/create')
    await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })
})
