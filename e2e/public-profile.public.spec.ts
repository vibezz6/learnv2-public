import { test, expect } from "@playwright/test";

test.describe("B176 public profile build", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
    });
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("nav omits SAT and College", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation");
    await expect(nav.getByRole("link", { name: "SAT", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "College", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Today" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Review" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Settings" })).toBeVisible();
  });

  test("SAT routes redirect home", async ({ page }) => {
    await page.goto("/sat/daily-quiz");
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/subjects/sat-prep");
    await expect(page).toHaveURL(/\/subjects$/);
  });

  test("subjects page shows foundation trio only", async ({ page }) => {
    await page.goto("/subjects");
    await expect(page.locator('a[href="/subjects/math"]')).toBeVisible();
    await expect(page.locator('a[href="/subjects/cs"]')).toBeVisible();
    await expect(page.locator('a[href="/subjects/probability"]')).toBeVisible();
    await expect(page.locator('a[href="/subjects/sat-prep"]')).toHaveCount(0);
    await expect(page.locator('a[href="/subjects/trading"]')).toHaveCount(0);
  });

  test("settings shows daily goal without SAT date", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Daily goal", exact: true })).toBeVisible();
    await expect(page.getByText(/days to SAT/i)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /SAT date/i })).toHaveCount(0);
  });
});
