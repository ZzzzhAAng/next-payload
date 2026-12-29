import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'
import { configureTestDatabase } from './tests/helpers/testDatabase'

configureTestDatabase()

const port = Number(process.env.CMS_E2E_PORT || 3100)
if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === 3000) {
  throw new Error('CMS_E2E_PORT must be a dedicated port between 1024 and 65535, excluding 3000.')
}
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
  webServer: {
    command: `pnpm exec next dev -H 127.0.0.1 -p ${port}`,
    reuseExistingServer: false,
    url: `${baseURL}/admin`,
    timeout: 120_000,
  },
})
