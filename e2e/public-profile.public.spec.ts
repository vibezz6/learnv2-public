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

  test("stats page omits SAT widgets", async ({ page }) => {
    await page.addInitScript(() => {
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
              dailyMinutes: { "2026-06-14": 30 },
              streaks: { current: 1, longest: 1, lastDate: "2026-06-14" },
              totalXp: 100,
              levelUpPending: null,
              dailyGoal: 30,
              dailyChallenges: {},
              reviewStreak: { current: 0, longest: 0 },
              recentlyVisited: [],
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
            note: "e2e",
            createdAt: Date.now(),
          },
        ]),
      );
    });
    await page.goto("/stats");
    await expect(page.getByRole("heading", { name: "Stats" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Mistakes and time" })).toHaveCount(0);
    await expect(page.getByText("Top mistake categories")).toHaveCount(0);
    await expect(page.getByText("SAT study")).toHaveCount(0);
    await expect(page.getByText(/SAT practice mistake/i)).toHaveCount(0);
  });

  test("settings shows export backup without SAT-only copy", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("button", { name: /Export progress/i })).toBeVisible();
  });

  test("command palette omits SAT and college on public profile", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Quick open" }).click();
    const palette = page.getByRole("dialog");
    await expect(palette).toBeVisible();
    await expect(palette.getByText(/Log SAT mistake/i)).toHaveCount(0);
    await expect(palette.getByText(/College hub/i)).toHaveCount(0);
    await expect(palette.getByRole("option", { name: /^Today\b/ })).toBeVisible();
  });
});
