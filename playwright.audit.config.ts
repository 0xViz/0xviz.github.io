// TEMPORARY audit config on a branch that is never merged.
// Reuses the repository's Playwright config and only swaps the browser engine,
// so Firefox and WebKit results can be recorded for the launch audit (D-01).
import base from './playwright.config'
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  ...base,
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
  ],
})
