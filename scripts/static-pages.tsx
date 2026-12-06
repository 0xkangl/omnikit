import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { pages } from "@/app/manifest";
import { renderPage } from "@/app/render-page";
import { writeSearchFiles } from "@/app/search-files";
import { namespacesForPath } from "@/i18n/messages";
import { localizedPath, routing } from "@/i18n/routing";
import { pageMeta } from "@/libs/seo";

function Head({ meta }: { meta: ReturnType<typeof pageMeta> }) {
  return (
    <>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      <link rel="canonical" href={meta.canonical} />
      {Object.entries(meta.alternates).map(([lang, href]) => (
        <link key={lang} rel="alternate" hrefLang={lang} href={href} />
      ))}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="OmniKit" />
      <meta property="og:locale" content={meta.ogLocale} />
      <meta property="og:url" content={meta.canonical} />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:image" content={meta.image} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
      <meta name="twitter:image" content={meta.image} />
    </>
  );
}

export async function generate(outDir: string) {
  const template = await readFile(join(outDir, "index.html"), "utf8");
  for (const locale of routing.locales) {
    const cache = new Map<string, unknown>();
    for (const { path } of pages) {
      const entries = await Promise.all(
        namespacesForPath(path).map(async (name) => {
          if (!cache.has(name)) {
            const data = await readFile(
              join(outDir, "locales", locale, name + ".json"),
              "utf8",
            );
            cache.set(name, JSON.parse(data));
          }
          return [name, cache.get(name)];
        }),
      );
      const messages = Object.fromEntries(entries);
      const state = { locale, path, messages };
      const page = await renderPage(state);
      if (!page) throw new Error(`Unresolved manifest page: ${path}`);
      const meta = pageMeta(locale, path, messages);
      const json = JSON.stringify(state).replaceAll("<", "\\u003c");
      const html = template
        .replace('<html lang="en">', `<html lang="${locale}">`)
        .replace("<!--page-head-->", () =>
          renderToStaticMarkup(<Head meta={meta} />),
        )
        .replace(
          "<!--page-state-->",
          () =>
            `<script type="application/json" id="page-state">${json}</script>`,
        )
        .replace("<!--page-body-->", () => renderToString(page));
      const pathname = localizedPath(locale, path);
      const file = join(outDir, pathname === "/" ? "index.html" : pathname.slice(1) + ".html");
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, html);
    }
  }
  await writeFile(
    join(outDir, "404.html"),
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>404 | OmniKit</title><main><h1>Page not found</h1><a href="/">OmniKit</a></main></html>',
  );
  await writeSearchFiles(outDir);
}
