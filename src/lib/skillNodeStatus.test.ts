import { describe, expect, it } from "vitest";
import { isNodeNavDisabled, statusMeta } from "./skillNodeStatus";

describe("statusMeta", () => {
  it("labels coming_soon distinctly from locked", () => {
    expect(statusMeta("coming_soon").label).toBe("Coming soon");
    expect(statusMeta("locked").label).toBe("Locked");
    expect(statusMeta("coming_soon").tagTone).toBe("warning");
  });

  it("marks locked and coming_soon as non-navigable", () => {
    expect(isNodeNavDisabled("locked")).toBe(true);
    expect(isNodeNavDisabled("coming_soon")).toBe(true);
    expect(isNodeNavDisabled("available")).toBe(false);
  });
});
