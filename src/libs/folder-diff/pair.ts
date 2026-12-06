// 按相对路径把两侧扫描结果配成 Entry 的前身（PairedFile）
import type { PairedFile, ScannedFile } from "./types";

export function pairFiles(a: ScannedFile[], b: ScannedFile[]): PairedFile[] {
  const map = new Map<string, PairedFile>();
  for (const f of a) map.set(f.path, { path: f.path, a: f.file, b: null });
  for (const f of b) {
    const existing = map.get(f.path);
    if (existing) existing.b = f.file;
    else map.set(f.path, { path: f.path, a: null, b: f.file });
  }
  return [...map.values()].sort((x, y) => x.path.localeCompare(y.path));
}
