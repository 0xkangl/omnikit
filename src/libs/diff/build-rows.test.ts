import { applyPatch } from "diff";
import { expect, it } from "vitest";
import { buildRows } from "./build-rows";

it.each([
  {
    before: "TITLE\nold\n",
    after: "title\nnew\n",
    expected: "TITLE\nnew\n",
    whitespace: false,
    casing: true,
  },
  {
    before: "  keep\nold\n",
    after: "keep\nnew\n",
    expected: "  keep\nnew\n",
    whitespace: true,
    casing: false,
  },
])(
  "exports only visible differences and applies cleanly to $before",
  ({ before, after, expected, whitespace, casing }) => {
    const { unifiedPatch } = buildRows(before, after, whitespace, casing);
    expect(applyPatch(before, unifiedPatch)).toBe(expected);
  },
);
