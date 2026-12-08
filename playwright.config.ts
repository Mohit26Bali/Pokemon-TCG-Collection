import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: { baseURL: 'http://localhost:5190', channel: 'msedge' },
  webServer: { command: 'npx vite --port 5190 --bypass-lock', url: 'http://localhost:5190', reuseExistingServer: false },
})
