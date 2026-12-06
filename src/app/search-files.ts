import { pages } from "./manifest";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { routing } from "../i18n/routing";
import { SITE_URL, localizedSiteUrl } from "../libs/site";
import { TOOLS, TOOL_CATEGORIES, CATEGORY_SLUGS } from "../libs/tools";
import toolsEn from "../../public/locales/en/tools.json";
import categoriesEn from "../../public/locales/en/categories.json";
import homeEn from "../../public/locales/en/home.json";

function xml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}

export async function writeSearchFiles(outDir: string) {
  const updated = new Date().toISOString();
  const entries = pages.flatMap(({ path, frequency, priority }) => {
    const alternates = ["x-default", ...routing.locales]
      .map((lang) => {
        const url = localizedSiteUrl(lang === "x-default" ? "en" : lang, path);
        return `<xhtml:link rel="alternate" hreflang="${lang}" href="${xml(url)}"/>`;
      })
      .join("");
    return routing.locales.map(
      (locale) =>
        `<url><loc>${xml(localizedSiteUrl(locale, path))}</loc>${alternates}<lastmod>${updated}</lastmod><changefreq>${frequency}</changefreq><priority>${path === "/" && locale !== "en" ? "0.9" : priority}</priority></url>`,
    );
  });
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
  ].join("\n");
  const lines = ["# OmniKit", "", "> " + homeEn.metaDescription, ""];
  const tools = new Map(TOOLS.map((tool) => [tool.key, tool]));
  for (const group of TOOL_CATEGORIES) {
    lines.push(
      "## " + categoriesEn[group.key].shortTitle,
      "",
      "Category page: " + SITE_URL + "/" + CATEGORY_SLUGS[group.key],
      "",
    );
    for (const key of group.tools) {
      const tool = tools.get(key);
      if (!tool) throw new Error("Unknown category tool: " + key);
      const copy = toolsEn[key as keyof typeof toolsEn];
      if (!copy || typeof copy === "string" || !("shortTitle" in copy))
        throw new Error("Missing English tool copy: " + key);
      lines.push(
        `- [${copy.shortTitle}](${SITE_URL}${tool.path}): ${copy.description}`,
      );
    }
    lines.push("");
  }
  await Promise.all([
    writeFile(join(outDir, "sitemap.xml"), sitemap),
    writeFile(
      join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    ),
    writeFile(join(outDir, "llms.txt"), lines.join("\n")),
  ]);
}
