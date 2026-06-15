import { test, expect } from "@playwright/test";

test.describe("B173 ⌘K keyboard regression", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "learnv2_preferences",
        JSON.stringify({ state: { onboardingCompleted: true, theme: "dark" }, version: 0 }),
      );
    });
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("Meta+K toggles palette open and closed", async ({ page }) => {
    await page.goto("/");
    await page.locator("body").click({ position: { x: 8, y: 8 } });
    const input = page.getByPlaceholder(/Quick open/i);
    await expect(input).toHaveCount(0);

    await page.keyboard.press("ControlOrMeta+KeyK");
    await expect(input).toBeVisible({ timeout: 10_000 });
    await expect(input).toBeFocused();

    await page.keyboard.press("ControlOrMeta+KeyK");
    await expect(input).toHaveCount(0);
  });

  test("arrow keys move selection; Enter navigates; Escape restores focus", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Quick open" });
    await trigger.focus();

    await page.keyboard.press("ControlOrMeta+KeyK");
    const input = page.getByPlaceholder(/Quick open/i);
    await expect(input).toBeFocused();

    const firstActive = await input.getAttribute("aria-activedescendant");
    expect(firstActive).toMatch(/^cmd-option-\d+$/);

    await page.keyboard.press("ArrowDown");
    const secondActive = await input.getAttribute("aria-activedescendant");
    expect(secondActive).not.toBe(firstActive);

    await page.keyboard.press("ArrowUp");
    await expect(input).toHaveAttribute("aria-activedescendant", firstActive!);

    await input.fill("Stats & transcript");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/stats/);
    await expect(input).toHaveCount(0);

    await page.goto("/");
    await trigger.focus();
    await page.keyboard.press("ControlOrMeta+KeyK");
    await expect(input).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(input).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});
