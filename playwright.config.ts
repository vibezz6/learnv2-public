import { defineConfig, devices } from "@playwright/test";

const isPublic = process.env.PLAYWRIGHT_PROFILE === "public";

export default defineConfig({
  testDir: "e2e",
  testMatch: isPublic ? "**/*.public.spec.ts" : "**/*.spec.ts",
  testIgnore: isPublic ? undefined : "**/*.public.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8080",
    trace: "on-first-retry",
    // Disable entrance animations (gated behind prefers-reduced-motion) so
    // Playwright's actionability "stability" check isn't tripped by transient
    // mount transitions.
    reducedMotion: "reduce",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: isPublic
      ? "npm run build:public && npm run preview"
      : "npm run build && npm run preview",
    url: "http://127.0.0.1:8080",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
