import { describe, expect, it } from "vitest";
import { exceedsTextByteLimit } from "../file/limits";

describe("exceedsTextByteLimit", () => {
  it.each(["abc", "中", "🚀", "\uD800"])("compares UTF-8 bytes for %j", (input) => {
    const byteLength = new TextEncoder().encode(input).byteLength;
    expect(exceedsTextByteLimit(input, byteLength)).toBe(false);
    expect(exceedsTextByteLimit(input, byteLength - 1)).toBe(true);
  });
});
