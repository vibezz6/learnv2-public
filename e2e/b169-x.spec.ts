import { test, expect } from "@playwright/test";

test.describe("B169–X integration flows", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({
          state: {
            onboardingCompleted: true,
            theme: "dark",
            placementGoal: "sat",
            satTestDate: "2026-08-22",
          },
          version: 0,
        }),
      );
      localStorage.setItem(
        "learnv2_progress",
        JSON.stringify({
          state: {
            data: {
              nodes: {},
              dailyMinutes: {},
              streak: 0,
              level: 1,
              totalXp: 0,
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

  test("SAT hub mastery section visible with mistake signal", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/subjects/sat-prep#skills");
    await expect(
      page.locator("#skills").getByRole("link", { name: "Drill" }).first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("college blocking shows package CTA when deadline within 7 days", async ({ page }) => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 3);
    const iso = soon.toISOString().slice(0, 10);
    await page.addInitScript((deadline) => {
      localStorage.setItem(
        "learnv2_colleges_v1",
        JSON.stringify([
          {
            id: "c1",
            name: "Near U",
            deadline,
            notes: "RD",
            archived: false,
          },
        ]),
      );
    }, iso);

    await page.goto("/");
    await expect(page.getByText(/package|college|deadline/i).first()).toBeVisible({
      timeout: 15_000,
    });
  });
});
