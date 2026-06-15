import { describe, expect, it } from "vitest";
import {
  buildFocusTodayOptions,
  isPaletteCommandVisible,
} from "@/features/search/commandPaletteProfile";

describe("CommandPalette public profile", () => {
  it("hides SAT commands when includeSat is false", () => {
    const satItems = [
      { section: "SAT", id: "sat-daily-5" },
      { section: "SAT", id: "sat-drill-weakest" },
      { section: "Actions", id: "log-mistake" },
      { section: "Actions", id: "start-focus" },
    ];
    for (const item of satItems) {
      expect(isPaletteCommandVisible(item, false)).toBe(false);
    }
    expect(isPaletteCommandVisible({ section: "Navigate", id: "today" }, false)).toBe(true);
    expect(isPaletteCommandVisible({ section: "Actions", id: "surprise" }, false)).toBe(true);
  });

  it("shows SAT commands when includeSat is true", () => {
    expect(isPaletteCommandVisible({ section: "SAT", id: "sat-daily-5" }, true)).toBe(true);
    expect(isPaletteCommandVisible({ section: "Actions", id: "log-mistake" }, true)).toBe(true);
  });

  it("omits college focus option when includeCollege is false", () => {
    const options = buildFocusTodayOptions(true, false);
    expect(options.some((o) => o.focus === "college")).toBe(false);
    expect(options.some((o) => o.focus === "sat")).toBe(true);
  });

  it("includes SAT and college focus options in full profile", () => {
    const options = buildFocusTodayOptions(true, true);
    expect(options.map((o) => o.focus)).toContain("sat");
    expect(options.map((o) => o.focus)).toContain("college");
  });
});
