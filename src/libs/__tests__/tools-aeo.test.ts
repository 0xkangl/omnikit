import { describe, it, expect } from "vitest";
import { TOOL_PATHS, TOOLS, TOOL_CATEGORIES } from "../tools";

describe("TOOL_PATHS", () => {
  it("contains every tool path from TOOLS", () => {
    for (const tool of TOOLS) {
      expect(TOOL_PATHS.has(tool.path), `Missing path ${tool.path}`).toBe(true);
    }
  });

  it("size matches TOOLS length", () => {
    expect(TOOL_PATHS.size).toBe(TOOLS.length);
  });
});

describe("TOOL_CATEGORIES", () => {
  it("lists each registered tool once across the browsing groups", () => {
    const groupedKeys = TOOL_CATEGORIES.flatMap((category) => category.tools);

    expect(groupedKeys.sort()).toEqual(TOOLS.map((tool) => tool.key).sort());
  });
});
