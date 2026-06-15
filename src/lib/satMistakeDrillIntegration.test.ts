import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addMistake } from "@/lib/satMistakeLog";
import { getDrillKey, getNextDrillCategory, markCategoryDrilled } from "@/lib/satDrillSchedule";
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

describe("satMistakeDrillIntegration", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = mockStorage();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("getNextDrillCategory prefers higher-priority triage skill", () => {
    addMistake(
      { section: "math", category: "Linear equations", skillId: "linear-equations", note: "a" },
      storage,
    );
    addMistake(
      { section: "math", category: "Linear equations", skillId: "linear-equations", note: "b" },
      storage,
    );
    addMistake(
      { section: "math", category: "Linear equations", skillId: "linear-equations", note: "c" },
      storage,
    );
    addMistake(
      { section: "math", category: "Quadratics", skillId: "quadratics", note: "d" },
      storage,
    );

    const top = getTopMistakeCategories(2, storage);
    expect(top[0]?.skillId).toBe("linear-equations");
    expect(top[0]?.count).toBe(3);

    const next = getNextDrillCategory(storage);
    expect(next?.skillId).toBe("linear-equations");

    markCategoryDrilled(getDrillKey(top[0]!), Date.now(), storage);
    const afterDrill = getNextDrillCategory(storage);
    expect(afterDrill?.skillId).toBe("quadratics");
  });
});
