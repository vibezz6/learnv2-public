import { test, expect } from "@playwright/test";

test.describe("B117–B140 UI polish", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
      localStorage.setItem(
        "learnv2_progress",
        JSON.stringify({
          state: {
            data: {
              nodes: {
                m1: {
                  completedAt: "2026-06-14T12:00:00.000Z",
                  startedAt: "2026-06-14T11:00:00.000Z",
                  timeSpentMinutes: 20,
                  quizScores: [],
                  quizHistory: [],
                },
              },
              dailyMinutes: { "2026-06-14": 45, "2026-06-13": 30 },
              streak: 2,
              level: 1,
              totalXp: 100,
              xpToNext: 400,
            },
          },
          version: 0,
        }),
      );
    });
  });

  test("subject breadcrumb uses display name", async ({ page }) => {
    await page.goto("/subjects/math");
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("Mathematics");
  });

  test("stats charts expose accessible labels", async ({ page }) => {
    await page.goto("/stats");
    await expect(page.getByRole("heading", { name: "Stats" })).toBeVisible();
    await expect(page.getByText("At a glance")).toBeVisible();
    const chart = page.locator('[role="img"][aria-label*="Study minutes"]').first();
    await expect(chart).toBeVisible({ timeout: 15_000 });
  });

  test("settings author tools collapsed by default", async ({ page }) => {
    await page.goto("/settings");
    const details = page.getByText("Author tools — lesson drafts");
    await expect(details).toBeVisible();
    await expect(page.getByText("Lesson drafts / Author")).not.toBeVisible();
  });
});
