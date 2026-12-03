import { defineConfig, devices } from "@playwright/test";

const PORT = 4174;

/**
 * Storefront e2e against local theme fixtures (see tests/fixtures). These are
 * hand-built approximations of Dawn and other OS 2.0 layouts, not the themes
 * themselves — see README "Testing on real themes" for the manual pass.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "off" },
  webServer: { command: `node scripts/fixture-server.mjs ${PORT}`, url: `http://localhost:${PORT}/dawn-index.html`, reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    // Cross-browser: `npx playwright install firefox webkit` then PW_ALL_BROWSERS=1 npm run test:e2e
    ...(process.env.PW_ALL_BROWSERS
      ? [
          { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
          { name: "mobile-webkit", use: { ...devices["iPhone 14"] } },
        ]
      : []),
  ],
});
