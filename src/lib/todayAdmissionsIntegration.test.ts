import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Subject } from "@/curriculum/types";
import { addEssayFromTemplate, loadEssayTracker, saveEssayTracker } from "@/lib/essayTracker";
import { collectUrgentAdmissionsRows } from "@/lib/admissionsSummary";
import { buildTodayPriority } from "@/lib/todayPriority";
import { saveColleges } from "@/lib/colleges";

function mockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => map.set(k, v),
  } as Storage;
}

describe("todayAdmissionsIntegration", () => {
  let storage: Storage;
  const subjects: Subject[] = [
    {
      id: "math",
      name: "Math",
      description: "",
      color: "#000",
      icon: "book",
      nodes: [],
    },
  ];

  beforeEach(() => {
    storage = mockStorage();
    vi.stubGlobal("localStorage", storage);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-24T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("urgent admissions rows feed buildTodayPriority urgent_college", () => {
    let essays = loadEssayTracker(storage);
    essays = addEssayFromTemplate(essays, "common-app-personal", { dueDate: "2026-05-26" });
    saveEssayTracker(essays, storage);

    saveColleges(
      {
        colleges: [
          {
            id: "c1",
            name: "Admit U",
            slug: "admit-u",
            deadline: "2026-05-26",
            createdAt: "2026-05-01T00:00:00.000Z",
          },
        ],
      },
      storage,
    );

    const urgent = collectUrgentAdmissionsRows(7, new Date(), undefined, undefined, storage);
    expect(urgent.some((row) => row.title.includes("Admit U") || row.detail?.includes("Admit U"))).toBe(
      true,
    );

    const priority = buildTodayPriority({
      subjects,
      getNodeStatus: () => "available",
      placementGoal: "sat",
      storage,
    });

    expect(priority.kind).toBe("urgent_college");
    expect(priority.href).toContain("/campus/application");
  });
});
