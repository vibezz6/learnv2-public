import { test, expect } from "@playwright/test";

test.describe("B223 PWA smoke (public build)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
    });
  });

  test("manifest has foundation-only copy", async ({ page }) => {
    await page.goto("/");
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    expect(href).toBeTruthy();
    const manifestUrl = new URL(href!, page.url()).toString();
    const response = await page.request.get(manifestUrl);
    expect(response.ok()).toBe(true);
    const json = (await response.json()) as { name?: string; description?: string; display?: string };
    expect(json.name).toContain("Learn");
    expect(json.display).toBe("standalone");
    const blob = JSON.stringify(json).toLowerCase();
    expect(blob).not.toContain("sat");
    expect(blob).not.toContain("college");
  });

  test("service worker registers on public preview", async ({ page }) => {
    await page.goto("/");
    await expect
      .poll(
        async () =>
          page.evaluate(async () => {
            const reg = await navigator.serviceWorker.getRegistration();
            return reg?.active?.state ?? reg?.installing?.state ?? reg?.waiting?.state ?? null;
          }),
        { timeout: 15_000 },
      )
      .toMatch(/activated|activating|installed|parsed/);
  });

  test("offline shell script is served", async ({ page }) => {
    const response = await page.request.get("/sw.js");
    expect(response.ok()).toBe(true);
    const body = await response.text();
    expect(body).toContain("CACHE_NAME");
  });
});
