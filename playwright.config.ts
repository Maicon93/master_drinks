import { defineConfig, devices } from '@playwright/test'
import { BASE_URL, lane, OUTPUT_FOLDER, SERVER_START_TIMEOUT, SIGNED_IN_STATE } from './tests/e2e/server'

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  globalSetup: './tests/e2e/warmUp.ts',
  outputDir: `${OUTPUT_FOLDER}/results`,
  // The tests of a lane share one database, and some of them change what the landing page shows.
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: `${OUTPUT_FOLDER}/report` }]],
  use: {
    baseURL: BASE_URL,
    storageState: SIGNED_IN_STATE,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    actionTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile-chromium', use: devices['Pixel 7'] },
    { name: 'mobile-webkit', use: devices['iPhone 15'] },
  ].filter(project => project.name.endsWith(lane)),
  webServer: {
    command: 'node tests/e2e/startServer.ts',
    url: BASE_URL,
    timeout: SERVER_START_TIMEOUT,
    // Never a server that is already there: it could be the one with the real data.
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
})
