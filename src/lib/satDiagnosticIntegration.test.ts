import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Subject, SkillNode } from "@/curriculum/types";
import { satPretestDraft1Questions } from "@/data/satPretestDraft1";
import { satPretestDraft3Questions } from "@/data/satPretestDraft3";
import { SAT_MISTAKE_LOG_KEY } from "@/lib/satMistakeLog";
import {
  completeSatPretestAttempt,
  recordSatPretestResponse,
  startSatPretestAttempt,
} from "@/lib/satPretest";
import { getNextDrillCategory } from "@/lib/satDrillSchedule";
import { getSatSkillMastery } from "@/lib/satSkillMastery";
import { getSatRecommendedLessons } from "@/lib/satRecommendedLessons";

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
  };
}

function miniSatSubject(nodeIds: string[]): Subject {
  return {
    id: "sat-prep",
    name: "SAT Prep",
    description: "",
    color: "#000",
    icon: "graduation-cap",
    nodes: nodeIds.map(
      (id): SkillNode => ({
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
        quiz:
          id === "st17"
            ? [
                { id: "q1", question: "Q", options: ["a", "b"], correctIndex: 0, explanation: "" },
                { id: "q2", question: "Q2", options: ["a", "b"], correctIndex: 0, explanation: "" },
              ]
            : [],
      }),
    ),
  };
}

describe("diagnostic → mastery → drill integration", () => {
  let storage: Storage;
  const subjects = [miniSatSubject(["st4", "st17", "st5"])];

  beforeEach(() => {
    storage = mockLocalStorage();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("links Draft 1 weak skills to mastery rows, gap lessons, and drill queue", () => {
    const attempt = startSatPretestAttempt("draft-1", satPretestDraft1Questions, storage);
    expect(attempt).not.toBeNull();

    const first = satPretestDraft1Questions[0]!;
    recordSatPretestResponse(
      {
        attemptId: attempt!.id,
        questionId: first.id,
        selectedChoiceId: first.choices[0]!.id,
        rationale: "Wrong on purpose to surface a gap.",
        timeSpentSeconds: 30,
      },
      satPretestDraft1Questions,
      storage,
    );

    for (let i = 1; i < satPretestDraft1Questions.length; i++) {
      const q = satPretestDraft1Questions[i]!;
      recordSatPretestResponse(
        {
          attemptId: attempt!.id,
          questionId: q.id,
          selectedChoiceId: q.correctChoiceId,
          rationale: "Checked traps before answering.",
          timeSpentSeconds: 20,
        },
        satPretestDraft1Questions,
        storage,
      );
    }

    completeSatPretestAttempt(attempt!.id, satPretestDraft1Questions, storage);

    const mastery = getSatSkillMastery(subjects, storage);
    const weakRow = mastery.find((row) => row.skillId === "linear-equations");
    expect(weakRow?.diagnostic).not.toBeNull();
    expect(weakRow?.diagnosticSource).toBe("baseline");
    expect(weakRow?.hasSignal).toBe(true);
    expect(weakRow?.weaknessScore).toBeGreaterThan(0);

    const plan = getSatRecommendedLessons(subjects, () => "available");
    expect(plan.source).toBe("pretest_gaps");
    expect(plan.draft1Complete).toBe(true);

    storage.setItem(
      SAT_MISTAKE_LOG_KEY,
      JSON.stringify([
        {
          id: "m1",
          date: "2026-06-14",
          section: "math",
          skillId: "linear-equations",
          category: "Linear equations",
          note: "post-diagnostic miss",
          createdAt: Date.now(),
        },
      ]),
    );

    const drill = getNextDrillCategory(storage);
    expect(drill?.skillId).toBe("linear-equations");

    const masteryAfter = getSatSkillMastery(subjects, storage);
    const rowAfter = masteryAfter.find((row) => row.skillId === "linear-equations");
    expect(rowAfter?.mistakeCount).toBe(1);
    expect(rowAfter?.drill?.due).toBe(true);
  });

  it("links Draft 3 completion to mastery retest signal and drill queue", () => {
    const draft1 = startSatPretestAttempt("draft-1", satPretestDraft1Questions, storage)!;
    for (const q of satPretestDraft1Questions) {
      recordSatPretestResponse(
        {
          attemptId: draft1.id,
          questionId: q.id,
          selectedChoiceId: q.correctChoiceId,
          rationale: "baseline",
          timeSpentSeconds: 15,
        },
        satPretestDraft1Questions,
        storage,
      );
    }
    completeSatPretestAttempt(draft1.id, satPretestDraft1Questions, storage);

    const draft3 = startSatPretestAttempt("draft-3", satPretestDraft3Questions, storage)!;
    const wrong = satPretestDraft3Questions[0]!;
    recordSatPretestResponse(
      {
        attemptId: draft3.id,
        questionId: wrong.id,
        selectedChoiceId: wrong.choices.find((c) => c.id !== wrong.correctChoiceId)!.id,
        rationale: "miss",
        timeSpentSeconds: 20,
      },
      satPretestDraft3Questions,
      storage,
    );
    for (let i = 1; i < satPretestDraft3Questions.length; i++) {
      const q = satPretestDraft3Questions[i]!;
      recordSatPretestResponse(
        {
          attemptId: draft3.id,
          questionId: q.id,
          selectedChoiceId: q.correctChoiceId,
          rationale: "ok",
          timeSpentSeconds: 15,
        },
        satPretestDraft3Questions,
        storage,
      );
    }
    completeSatPretestAttempt(draft3.id, satPretestDraft3Questions, storage);

    const mastery = getSatSkillMastery(subjects, storage);
    const retestRow = mastery.find((row) => row.diagnosticSource === "retest");
    expect(retestRow?.diagnostic).not.toBeNull();

    storage.setItem(
      SAT_MISTAKE_LOG_KEY,
      JSON.stringify([
        {
          id: "m-draft3",
          date: "2026-06-14",
          section: "math",
          skillId: retestRow?.skillId ?? "linear-equations",
          category: "Linear equations",
          note: "post-draft3",
          createdAt: Date.now(),
        },
      ]),
    );

    expect(getNextDrillCategory(storage)?.skillId).toBeTruthy();
  });
});
