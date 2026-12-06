import { mkdtemp, rm } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

// Keep the temporary ESM bundle inside the project for Node package resolution.
const directory = await mkdtemp(resolve("node_modules/.prerender-"));
try {
  await build({
    build: {
      ssr: "scripts/static-pages.tsx",
      outDir: directory,
      copyPublicDir: false,
      rolldownOptions: { output: { entryFileNames: "entry.mjs" } },
    },
  });
  const { generate } = await import(pathToFileURL(join(directory, "entry.mjs")).href);
  await generate(resolve("dist"));
} finally {
  await rm(directory, { recursive: true, force: true });
}
