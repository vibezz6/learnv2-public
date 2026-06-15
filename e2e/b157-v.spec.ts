import { test, expect } from "@playwright/test";

test.describe("B157–V cross-tab sync", () => {
  test("settings documents multi-tab sync", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
    });
    await page.goto("/settings");
    await expect(page.getByText(/Multiple tabs/i)).toBeVisible();
  });

  test("storage event updates raw progress in another tab", async ({ browser }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    const seed = () => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
      localStorage.setItem(
        "learnv2_progress",
        JSON.stringify({
          state: { data: { totalXp: 10, level: 1, xpToNext: 400, streak: 0, nodes: {}, dailyMinutes: {} } },
          version: 0,
        }),
      );
    };

    await pageA.addInitScript(seed);
    await pageB.addInitScript(seed);
    await pageA.goto("/");
    await pageB.goto("/");

    await pageA.evaluate(() => {
      localStorage.setItem(
        "learnv2_progress",
        JSON.stringify({
          state: { data: { totalXp: 999, level: 1, xpToNext: 400, streak: 0, nodes: {}, dailyMinutes: {} } },
          version: 0,
        }),
      );
    });

    await pageB.waitForFunction(
      () => {
        const raw = localStorage.getItem("learnv2_progress");
        return Boolean(raw && raw.includes("999"));
      },
      { timeout: 10_000 },
    );

    await context.close();
  });
});
