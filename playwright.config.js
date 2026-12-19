// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Optional environment variables (nothing is required to run the suite):
 *   BASE_URL     site under test               (default: https://authorized-partner.vercel.app)
 *   SLOW_MO      delay in ms between actions   (default: 0, e.g. 300 with --headed to watch it)
 *   HTTPS_PROXY  send browser + API traffic through a proxy (corporate networks)
 */
const proxyServer = process.env.HTTPS_PROXY || process.env.https_proxy;

module.exports = defineConfig({
  testDir: './tests',

  // The signup waits for a real OTP e-mail, so one test can take a couple of minutes.
  timeout: 5 * 60 * 1000,
  expect: { timeout: 15 * 1000 },

  // Every run creates real accounts on a shared staging backend: keep it serial.
  fullyParallel: false,
  workers: 1,
  retries: 0,

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'https://authorized-partner.vercel.app',
    actionTimeout: 20 * 1000,
    navigationTimeout: 60 * 1000,
    screenshot: 'only-on-failure',
    video: { mode: 'on', size: { width: 1280, height: 720 } },
    trace: 'retain-on-failure',
    proxy: proxyServer ? { server: proxyServer } : undefined,
    launchOptions: { slowMo: Number(process.env.SLOW_MO) || 0 },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
    },
  ],
});
