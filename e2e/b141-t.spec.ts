import { test, expect } from "@playwright/test";

test.describe("B141–T mastery and stats", () => {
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
              dailyMinutes: { "2026-06-14": 45 },
              streak: 1,
              level: 1,
              totalXp: 100,
              xpToNext: 400,
            },
          },
          version: 0,
        }),
      );
      localStorage.setItem(
        "learnv2_sat_mistakes_v1",
        JSON.stringify([
          {
            id: "m1",
            date: "2026-06-14",
            section: "math",
            skillId: "linear-equations",
            category: "Linear equations",
            note: "test",
            createdAt: Date.now(),
          },
        ]),
      );
    });
  });

  test("SAT mastery table shows column headers on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/subjects/sat-prep#skills");
    await expect(page.locator("#skills").getByText("Sec", { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#skills").getByText("Trend", { exact: true })).toBeVisible();
  });

  test("stats deeper analytics collapsed by default", async ({ page }) => {
    await page.goto("/stats");
    const toggle = page.locator('section[aria-label="Deeper analytics"] button').first();
    await expect(toggle).toBeVisible({ timeout: 15_000 });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("stats charts expose accessible labels when expanded", async ({ page }) => {
    await page.goto("/stats");
    const toggle = page.locator('section[aria-label="Deeper analytics"] button').first();
    await toggle.click();
    const chart = page.locator('[role="img"][aria-label*="minutes"]').first();
    await expect(chart).toBeVisible({ timeout: 15_000 });
  });
});
