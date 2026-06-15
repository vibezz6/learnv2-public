import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { QuizQuestion, SkillNode, Subject } from "@/curriculum/types";
import { addMistake } from "@/lib/satMistakeLog";
import { buildSatMicroDrill } from "@/lib/satMicroDrills";
import { getTopMistakeCategories } from "@/lib/satMistakeTriage";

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

function q(id: string): QuizQuestion {
  return { id, question: `Q ${id}?`, options: ["a", "b"], correctIndex: 0, explanation: "" };
}

function node(id: string, name: string, questionCount = 2): SkillNode {
  const quiz = Array.from({ length: questionCount }, (_, i) => q(`${id}-q${i + 1}`));
  return {
    id,
    name,
    description: "",
    xpValue: 10,
    parentIds: [],
    estimatedMinutes: 10,
    resources: [],
    keyConcepts: [name],
    whyItMatters: "",
    practiceProblems: [],
    difficulty: "beginner",
    quiz,
  };
}

function satSubject(): Subject {
  return {
    id: "sat-prep",
    name: "SAT",
    description: "",
    color: "#000",
    icon: "g",
    nodes: [node("st17", "Linear"), node("st4", "Algebra")],
  };
}

describe("satMicroDrillIntegration", () => {
  let storage: Storage;
  const subjects = [satSubject()];

  beforeEach(() => {
    storage = mockStorage();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("prefers questions for the targeted weak skill", () => {
    addMistake(
      { section: "math", category: "Linear equations", skillId: "linear-equations", note: "a" },
      storage,
    );
    addMistake(
      { section: "math", category: "Linear equations", skillId: "linear-equations", note: "b" },
      storage,
    );
    addMistake(
      { section: "math", category: "Quadratics", skillId: "quadratics", note: "c" },
      storage,
    );

    const primary = getTopMistakeCategories(1, storage)[0]!;
    expect(primary.skillId).toBe("linear-equations");

    const drill = buildSatMicroDrill(subjects, storage, 5, primary);
    const nodeIds = drill.questions.map((q) => q.nodeId);
    expect(drill.questions.length).toBeGreaterThan(0);
    expect(nodeIds[0]).toBe("st17");
    expect(nodeIds.every((id) => id === "st17" || id === "st4")).toBe(true);
  });
});
