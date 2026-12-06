import { describe, it, expect } from "vitest";
import { pairFiles } from "../pair";
import type { ScannedFile } from "../types";

function sf(path: string): ScannedFile {
  return { path, file: new File(["x"], path.split("/").pop()!) };
}

describe("pairFiles", () => {
  it("同路径配对，单侧存在时另一侧为 null", () => {
    const res = pairFiles([sf("a.txt"), sf("only-a.txt")], [sf("a.txt"), sf("only-b.txt")]);
    expect(res.map((p) => p.path)).toEqual(["a.txt", "only-a.txt", "only-b.txt"]);
    const byPath = Object.fromEntries(res.map((p) => [p.path, p]));
    expect(byPath["a.txt"].a).not.toBeNull();
    expect(byPath["a.txt"].b).not.toBeNull();
    expect(byPath["only-a.txt"].b).toBeNull();
    expect(byPath["only-b.txt"].a).toBeNull();
  });

  it("结果按路径升序", () => {
    const res = pairFiles([sf("z.txt"), sf("a/b.txt")], []);
    expect(res.map((p) => p.path)).toEqual(["a/b.txt", "z.txt"]);
  });

  it("两侧都空返回空数组", () => {
    expect(pairFiles([], [])).toEqual([]);
  });
});
