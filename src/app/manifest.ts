import { TOOLS } from "../libs/tools";

export const pages = [
  { path: "/", frequency: "weekly", priority: "1" },
  ...TOOLS.map(({ path }) => ({ path, frequency: "monthly", priority: "0.8" })),
  ...["terms", "privacy"].map((key) => ({
    path: "/tnc/" + key,
    frequency: "monthly",
    priority: "0.3",
  })),
];
