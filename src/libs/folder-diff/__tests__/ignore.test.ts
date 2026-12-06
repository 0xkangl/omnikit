import { describe, it, expect } from "vitest";
import { isIgnoredPath } from "../ignore";

describe("isIgnoredPath", () => {
  it("命中名单中的目录段", () => {
    expect(isIgnoredPath("node_modules/react/index.js")).toBe(true);
    expect(isIgnoredPath("src/node_modules/a.js")).toBe(true);
    expect(isIgnoredPath(".git/HEAD")).toBe(true);
  });

  it("命中名单中的文件名", () => {
    expect(isIgnoredPath(".DS_Store")).toBe(true);
    expect(isIgnoredPath("images/Thumbs.db")).toBe(true);
  });

  it("不误伤相似名字", () => {
    expect(isIgnoredPath("src/index.ts")).toBe(false);
    expect(isIgnoredPath("my_node_modules/a.js")).toBe(false);
    expect(isIgnoredPath("git/notes.md")).toBe(false);
  });
});
