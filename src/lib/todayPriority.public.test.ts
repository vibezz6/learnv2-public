import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SkillNode, Subject } from "@/curriculum/types";
import { addEssayFromTemplate, loadEssayTracker, saveEssayTracker } from "@/lib/essayTracker";
import { buildTodayPriority } from "@/lib/todayPriority";

const profile = vi.hoisted(() => ({
  includeSat: true,
  includeCollege: true,
}));

vi.mock("@/lib/buildFeatures", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/buildFeatures")>();
  return {
    ...actual,
    get includeSat() {
      return profile.includeSat;
    },
    get includeCollege() {
      return profile.includeCollege;
    },
  };
});

function mockLocalStorage(): Storage {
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

function node(id: string): SkillNode {
  return {
    id,
    name: `Lesson ${id}`,
    description: "",
    xpValue: 10,
    parentIds: [],
    estimatedMinutes: 10,
    resources: [],
    keyConcepts: [],
    whyItMatters: "",
    practiceProblems: [],
    difficulty: "beginner",
  };
}

describe("todayPriority public profile gates", () => {
  let storage: Storage;
  const subjects: Subject[] = [
    {
      id: "sat-prep",
      name: "SAT Prep",
      description: "",
      color: "#000",
      icon: "book",
      nodes: [node("st1")],
    },
  ];

  beforeEach(() => {
    storage = mockLocalStorage();
    vi.stubGlobal("localStorage", storage);
    profile.includeSat = true;
    profile.includeCollege = true;
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-24T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("suppresses college urgent priority when includeCollege is false", () => {
    profile.includeCollege = false;
    let essays = loadEssayTracker(storage);
    essays = addEssayFromTemplate(essays, "common-app-personal", { dueDate: "2026-05-20" });
    saveEssayTracker(essays, storage);

    const priority = buildTodayPriority({
      subjects,
      getNodeStatus: () => "available",
      placementGoal: "sat",
      storage,
    });

    expect(priority.kind).not.toBe("urgent_college");
  });

  it("returns urgent_college when college features are enabled", () => {
    let essays = loadEssayTracker(storage);
    essays = addEssayFromTemplate(essays, "common-app-personal", { dueDate: "2026-05-20" });
    saveEssayTracker(essays, storage);

    const priority = buildTodayPriority({
      subjects,
      getNodeStatus: () => "available",
      placementGoal: "sat",
      storage,
    });

    expect(priority.kind).toBe("urgent_college");
  });

  it("suppresses SAT priority when includeSat is false", () => {
    profile.includeSat = false;
    profile.includeCollege = true;

    const priority = buildTodayPriority({
      subjects,
      getNodeStatus: () => "available",
      placementGoal: "sat",
      storage,
    });

    expect(priority.kind).not.toBe("sat");
    expect(priority.surface).not.toBe("sat");
  });
});
