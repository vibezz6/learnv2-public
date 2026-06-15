import { test, expect } from "@playwright/test";

test.describe("PWA update banner (public build)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
    });
  });

  test("shows reload prompt when a service worker update is ready", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.learnv2TestSwUpdate?.());
    await expect(page.getByText(/new version is ready/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Reload" })).toBeVisible();
  });
});
