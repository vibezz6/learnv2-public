import { describe, expect, it } from "vitest";
import { resolveBreadcrumb } from "./navigation";

describe("resolveBreadcrumb", () => {
  it("uses catalog display name for subject crumbs", () => {
    const crumbs = resolveBreadcrumb("/subjects/math");
    expect(crumbs).toEqual([
      { label: "Subjects", to: "/subjects" },
      { label: "Mathematics" },
    ]);
  });

  it("keeps SAT Prep shortcut crumb", () => {
    expect(resolveBreadcrumb("/subjects/sat-prep")).toEqual([{ label: "SAT Prep" }]);
  });

  it("uses display name on lesson paths", () => {
    const crumbs = resolveBreadcrumb("/subjects/math/m1");
    expect(crumbs[1]?.label).toBe("Mathematics");
  });
});
