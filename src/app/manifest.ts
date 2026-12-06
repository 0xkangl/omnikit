import { TOOLS, CATEGORY_SLUGS } from "../libs/tools";

export const pages = [
  { path: "/", frequency: "weekly", priority: "1" },
  ...TOOLS.map(({ path }) => ({ path, frequency: "monthly", priority: "0.8" })),
  ...Object.values(CATEGORY_SLUGS).map((slug) => ({
    path: "/" + slug,
    frequency: "weekly",
    priority: "0.7",
  })),
  ...["terms", "privacy"].map((key) => ({
    path: "/tnc/" + key,
    frequency: "monthly",
    priority: "0.3",
  })),
];
