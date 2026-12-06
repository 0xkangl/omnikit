import { describe, it, expect, vi } from "vitest";
import { stripRoot, collectFromEntry, collectFromFileList, TooManyFilesError } from "../scan";
import { MAX_FOLDER_FILES } from "../types";

function fakeFile(rel: string): File {
  return { name: rel.split("/").pop()!, webkitRelativePath: rel, size: 1 } as unknown as File;
}

describe("stripRoot", () => {
  it("去掉首段根目录名", () => {
    expect(stripRoot("root/src/index.ts")).toBe("src/index.ts");
  });
  it("无斜杠时原样返回", () => {
    expect(stripRoot("file.txt")).toBe("file.txt");
  });
});

describe("collectFromFileList", () => {
  it("收集文件并记录根目录名", () => {
    const res = collectFromFileList([fakeFile("proj/a.txt"), fakeFile("proj/src/b.ts")], false);
    expect(res.folderName).toBe("proj");
    expect(res.files.map((f) => f.path)).toEqual(["a.txt", "src/b.ts"]);
    expect(res.ignoredCount).toBe(0);
  });

  it("默认过滤忽略名单并计数", () => {
    const res = collectFromFileList(
      [fakeFile("proj/a.txt"), fakeFile("proj/node_modules/x.js"), fakeFile("proj/.DS_Store")],
      false
    );
    expect(res.files.map((f) => f.path)).toEqual(["a.txt"]);
    expect(res.ignoredCount).toBe(2);
  });

  it("对文件选择器列出的同一忽略目录只计一次", () => {
    const res = collectFromFileList(
      [fakeFile("p/.git/HEAD"), fakeFile("p/.git/objects/a"), fakeFile("p/src/.git/HEAD")],
      false
    );
    expect(res.ignoredCount).toBe(2);
  });

  it("includeIgnored=true 时不过滤", () => {
    const res = collectFromFileList([fakeFile("proj/node_modules/x.js")], true);
    expect(res.files).toHaveLength(1);
    expect(res.ignoredCount).toBe(0);
  });

  it("超过上限抛 TooManyFilesError", () => {
    const files = Array.from({ length: MAX_FOLDER_FILES + 1 }, (_, i) => fakeFile(`p/f${i}`));
    expect(() => collectFromFileList(files, false)).toThrow(TooManyFilesError);
  });
});

describe("collectFromEntry", () => {
  it("默认不读取被忽略目录中的任何条目", async () => {
    const ignored = {
      name: "node_modules",
      isDirectory: true,
      createReader: vi.fn(() => ({
        readEntries: (receive: (batch: never[]) => void) => receive([]),
      })),
    };
    const batches = [[ignored], []];
    const root = {
      name: "root",
      createReader: () => ({
        readEntries: (receive: (batch: (typeof ignored)[]) => void) =>
          receive(batches.shift() ?? []),
      }),
    } as unknown as FileSystemDirectoryEntry;

    expect(await collectFromEntry(root, false)).toEqual({
      files: [],
      folderName: "root",
      ignoredCount: 1,
    });
    expect(ignored.createReader).not.toHaveBeenCalled();
  });
});
