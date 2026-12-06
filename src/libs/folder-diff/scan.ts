// 文件夹扫描：input[webkitdirectory] 走 collectFromFileList，
// 拖拽走 collectFromEntry（FileSystemEntry 递归，忽略目录直接剪枝不下钻）。
import { firstIgnoredPath, IGNORED_NAMES } from "./ignore";
import { MAX_FOLDER_FILES, type ScannedFile, type ScanResult } from "./types";

export class TooManyFilesError extends Error {
  constructor() {
    super("too many files");
    this.name = "TooManyFilesError";
  }
}

// webkitRelativePath 形如 "root/sub/file.txt"，去掉首段根目录名
export function stripRoot(relPath: string): string {
  const idx = relPath.indexOf("/");
  return idx === -1 ? relPath : relPath.slice(idx + 1);
}

export function collectFromFileList(files: readonly File[], includeIgnored: boolean): ScanResult {
  const out: ScannedFile[] = [];
  const ignoredPaths = new Set<string>();
  let folderName = "";
  for (const f of files) {
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    if (!folderName) folderName = rel.split("/")[0] ?? "";
    const path = stripRoot(rel);
    const ignoredPath = includeIgnored ? null : firstIgnoredPath(path);
    if (ignoredPath !== null) {
      ignoredPaths.add(ignoredPath);
      continue;
    }
    out.push({ path, file: f });
    if (out.length > MAX_FOLDER_FILES) throw new TooManyFilesError();
  }
  return { files: out, ignoredCount: ignoredPaths.size, folderName };
}

// readEntries 每次最多返回 100 条，必须循环读到空为止
function readAllEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const all: FileSystemEntry[] = [];
    const step = () => {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(all);
          return;
        }
        all.push(...batch);
        step();
      }, reject);
    };
    step();
  });
}

function entryFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject));
}

export async function collectFromEntry(
  root: FileSystemDirectoryEntry,
  includeIgnored: boolean
): Promise<ScanResult> {
  const out: ScannedFile[] = [];
  let ignoredCount = 0;

  async function walk(dir: FileSystemDirectoryEntry, prefix: string): Promise<void> {
    const children = await readAllEntries(dir.createReader());
    for (const child of children) {
      const path = prefix ? `${prefix}/${child.name}` : child.name;
      if (!includeIgnored && IGNORED_NAMES.has(child.name)) {
        ignoredCount++;
        continue;
      }
      if (child.isDirectory) {
        await walk(child as FileSystemDirectoryEntry, path);
      } else {
        out.push({ path, file: await entryFile(child as FileSystemFileEntry) });
        if (out.length > MAX_FOLDER_FILES) throw new TooManyFilesError();
      }
    }
  }

  await walk(root, "");
  return { files: out, ignoredCount, folderName: root.name };
}
