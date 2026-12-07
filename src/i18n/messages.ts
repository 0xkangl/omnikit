import { CATEGORY_SLUGS } from "../libs/tools";

export const DEFAULT_LOCALE = "en";

const categories = new Set(Object.values(CATEGORY_SLUGS));
const shared: Record<string, string> = {
  "folder-diff": "diff",
};

export function namespacesForPath(path: string): string[] {
  const key = path.split("/").pop() || "home";
  const result = ["common", "tools", "categories"];
  if (!categories.has(key)) result.push(key);
  if (shared[key]) result.push(shared[key]);
  return result;
}
