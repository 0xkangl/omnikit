// 固定忽略名单：扫描阶段剪枝，不参与配对。数量对用户明示。
export const IGNORED_NAMES: ReadonlySet<string> = new Set([
  ".git",
  "node_modules",
  ".DS_Store",
  "Thumbs.db",
  ".svn",
  ".hg",
]);

export function isIgnoredPath(relPath: string): boolean {
  return firstIgnoredPath(relPath) !== null;
}

export function firstIgnoredPath(relPath: string): string | null {
  const parts = relPath.split("/");
  const index = parts.findIndex((part) => IGNORED_NAMES.has(part));
  return index < 0 ? null : parts.slice(0, index + 1).join("/");
}
