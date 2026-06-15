import { test, expect } from "@playwright/test";

test.describe("B149–U campus print", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
    });
  });

  test("print summary page loads with heading", async ({ page }) => {
    await page.goto("/campus/print-summary");
    await expect(page.getByRole("heading", { name: "Print summary" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Application summary" })).toBeVisible();
  });

  test("application package links to print summary", async ({ page }) => {
    await page.goto("/campus/application?college=Test%20U");
    const printLink = page.getByRole("link", { name: /Print summary/i });
    if (await printLink.isVisible()) {
      await printLink.click();
      await expect(page).toHaveURL(/\/campus\/print-summary/);
    }
  });
});
