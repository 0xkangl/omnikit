import fuzzysort from "fuzzysort";
import type { ToolCard } from "./tools";

export function searchTools(query: string, tools: ToolCard[]): ToolCard[] {
  if (!query.trim()) return tools;
  const term = query.trim().toLowerCase();
  const results = fuzzysort.go(term, tools, {
    keys: ["title", "searchTerms", "description", "key"],
    scoreFn: (r) => {
      const titleScore = r[0]?.score ?? 0;
      const termsScore = r[1]?.score ?? 0;
      const descScore = r[2]?.score ?? 0;
      const keyScore = r[3]?.score ?? 0;
      return Math.max(titleScore * 2, termsScore * 2, descScore, keyScore);
    },
  });
  const matches = results.map((result) => result.obj);
  const exactIndex = matches.findIndex(
    (tool) => tool.key.toLowerCase() === term || tool.path.slice(1) === term,
  );
  if (exactIndex > 0) matches.unshift(...matches.splice(exactIndex, 1));
  return matches;
}
