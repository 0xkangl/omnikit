import { cp, rm, rmdir } from "node:fs/promises";

// 清理旧版构建生成的文件，避免 Vite 将其复制到发布产物。
await rm("public/dbviewer/sql-wasm.wasm", { force: true });
try {
  await rmdir("public/dbviewer");
} catch (error) {
  if (error.code !== "ENOENT" && error.code !== "ENOTEMPTY") throw error;
}

await cp("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/pdf.worker.min.mjs");
for (const directory of ["cmaps", "iccs", "standard_fonts", "wasm"]) {
  await cp("node_modules/pdfjs-dist/" + directory, "public/pdfjs/" + directory, { recursive: true });
}
