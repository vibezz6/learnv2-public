import type { StudyIntentFocus } from "@/lib/studyIntent";

export interface PaletteCommandRef {
  section: string;
  id: string;
}

/** Whether a palette item should appear when SAT features are gated off. */
export function isPaletteCommandVisible(item: PaletteCommandRef, includeSat: boolean): boolean {
  return (
    includeSat ||
    (item.section !== "SAT" &&
      item.id !== "log-mistake" &&
      item.id !== "start-focus" &&
      !item.id.startsWith("sat-"))
  );
}

export function buildFocusTodayOptions(
  includeSat: boolean,
  includeCollege: boolean,
): { focus: StudyIntentFocus; label: string }[] {
  return [
    ...(includeSat ? [{ focus: "sat" as const, label: "Focus today: SAT prep" }] : []),
    ...(includeCollege
      ? [{ focus: "college" as const, label: "Focus today: College deadlines" }]
      : []),
    { focus: "catch_up", label: "Focus today: Catch up" },
    { focus: "default", label: "Focus today: Balanced" },
  ];
}
