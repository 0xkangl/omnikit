import type { PDFDocumentProxy } from "pdfjs-dist";

export async function withPdfDocument<T>(
  data: ArrayBuffer,
  read: (pdf: PDFDocumentProxy) => T | Promise<T>
): Promise<T> {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const task = getDocument({
    // The worker takes ownership of the buffer. Keep the caller's original reusable.
    data: new Uint8Array(data.slice(0)),
    cMapUrl: "/pdfjs/cmaps/",
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    iccUrl: "/pdfjs/iccs/",
    wasmUrl: "/pdfjs/wasm/",
  });
  try {
    return await read(await task.promise);
  } finally {
    await task.destroy();
  }
}
