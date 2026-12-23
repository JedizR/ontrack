import { defineConfig, devices } from '@playwright/test';

// E2E_PORT lets two worktrees run end to end tests side by side without reusing each other's server
const PORT = Number(process.env.E2E_PORT) || 5199;
// Safari on an iPhone with its toolbars showing (390 by 664), WebKit, the mock back end, Bangkok time
const phone = { ...devices['iPhone 13'], locale: 'en-US', timezoneId: 'Asia/Bangkok' };

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: `test-results/${PORT}`,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    trace: process.env.CI ? 'retain-on-failure' : 'off',
    actionTimeout: 8000,
    // E2E_BASE_URL may be a Vercel preview behind deployment protection
    extraHTTPHeaders: process.env.VERCEL_AUTOMATION_BYPASS_SECRET ? { 'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET } : undefined,
  },
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: `pnpm vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // no hot reload: an edit during a run must not reload its pages
    env: { VITE_BACKEND: 'mock', VISION_PROVIDER: 'mock', NO_HMR: '1' },
  },
  projects: [
    { name: 'light', testMatch: /(app|sync|onboarding|landing|today|log|train|progress|supplements|scan|friends|settings|plans)\.spec\.ts/, use: { ...phone, colorScheme: 'light' } },
    { name: 'dark', testMatch: /app\.spec\.ts/, use: { ...phone, colorScheme: 'dark' } },
    // a real scan: Chromium's fake camera plays a clip of a barcode, which WebKit cannot. Chromium on Linux has no
    // BarcodeDetector, so CI reads it with the WebAssembly reader Safari uses; macOS uses Chrome's own
    {
      name: 'camera',
      testMatch: /camera\.spec\.ts/,
      use: {
        ...devices['Pixel 7'],
        locale: 'en-US',
        timezoneId: 'Asia/Bangkok',
        permissions: ['camera'],
        launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=tests/fixtures/barcodes/scan.y4m'] },
      },
    },
    // offline, updating and the start time, against a production build (E2E_BASE_URL, see pwa.spec.ts)
    { name: 'pwa', testMatch: /pwa\.spec\.ts/, use: { ...phone } },
    // every animation, measured on a production build (motion.spec.ts); the camera's in Chromium
    // once more on a hiccup of the computer, which it lists as flaky; what is broken fails twice
    { name: 'motion', retries: 1, testMatch: /motion\.spec\.ts/, grepInvert: /@camera/, use: { ...phone } },
    { name: 'motion-camera', retries: 1, testMatch: /motion\.spec\.ts/, grep: /@camera/, use: { ...devices['Pixel 7'], locale: 'en-US', timezoneId: 'Asia/Bangkok', permissions: ['camera', 'microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } } },
    // every screen at the edges: small and large phones, large text
    { name: 'layout', testMatch: /layout\.spec\.ts/, use: { ...phone } },
  ],
});
