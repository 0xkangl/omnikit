// Folder Diff 共享类型：Worker（libs/folder-diff/ 内 bundle 安全）与主线程共用。
// 术语见根目录 CONTEXT.md 的 Folder Diff 小节。

export const MAX_FOLDER_FILES = 10_000;
export const HASH_MAX_BYTES = 100 * 1024 * 1024;

export type EntryStatus = "added" | "removed" | "modified" | "identical" | "skipped";

// 扫描产物：相对路径（不含所选根目录名）+ File 对象
export type ScannedFile = { path: string; file: File };

export type ScanResult = {
  files: ScannedFile[];
  // 每个被发现的忽略文件或整棵忽略目录计为一项。
  ignoredCount: number;
  folderName: string;
};

// 配对产物：单侧为 null 表示该侧不存在
export type PairedFile = { path: string; a: File | null; b: File | null };

// 比对结论条目（Worker 返回，UI 消费）
export type FolderEntry = {
  path: string;
  status: EntryStatus;
  aSize: number | null;
  bSize: number | null;
};

export type CompareRequest = { id: number; pairs: PairedFile[] };
export type CompareProgress = { id: number; kind: "progress"; done: number; total: number };
export type CompareDone = { id: number; kind: "done"; entries: FolderEntry[] };
export type CompareError = { id: number; kind: "error"; message: string };
export type CompareWorkerMessage = CompareProgress | CompareDone | CompareError;
