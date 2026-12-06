import { cp, mkdir } from "node:fs/promises";

await mkdir("public/dbviewer", { recursive: true });
await cp("node_modules/sql.js/dist/sql-wasm-browser.wasm", "public/dbviewer/sql-wasm.wasm");
await cp("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/pdf.worker.min.mjs");
for (const directory of ["cmaps", "iccs", "standard_fonts", "wasm"]) {
  await cp("node_modules/pdfjs-dist/" + directory, "public/pdfjs/" + directory, { recursive: true });
}
