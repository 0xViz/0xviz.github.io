import base from '../../playwright.config'
import { defineConfig } from '@playwright/test'

// Audit only (temporary branch): same setup, but the app runs in direct mode like the published site.
const PORT = 57451
export default defineConfig({
  ...base,
  testDir: '.',
  use: { ...base.use, baseURL: `http://localhost:${PORT}` },
  webServer: { command: `npm run dev -- --port ${PORT}`, url: `http://localhost:${PORT}`, env: { VITE_MARKET_DATA_SOURCE: 'direct' }, reuseExistingServer: false, timeout: 120_000, stdout: 'ignore', stderr: 'pipe' },
})
