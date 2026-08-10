import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright config for Next.js City Hero Map.
 * Location: playwright.config.ts
 */
const devUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3010";

export default defineConfig({
  testDir: ".",
  testMatch: ["e2e/**/*.spec.ts", ".qa/runs/**/*.spec.ts"],
  outputDir: ".qa/test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: devUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx next dev -p 3010",
    url: devUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
