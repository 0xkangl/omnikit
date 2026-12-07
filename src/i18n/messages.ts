export const DEFAULT_LOCALE = "en";

const shared: Record<string, string> = {
  "folder-diff": "diff",
};

export function namespacesForPath(path: string): string[] {
  const key = path.split("/").pop() || "home";
  const result = ["common", "tools", key];
  if (shared[key]) result.push(shared[key]);
  return result;
}
