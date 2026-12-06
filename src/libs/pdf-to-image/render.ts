import type { PDFDocumentProxy } from "pdfjs-dist";
import { withPdfDocument } from "../pdf/document";
import type { RenderOptions, RenderResult, RenderProgress } from "./types";

/**
 * Returns total page count from a PDF ArrayBuffer.
 * Uses pdfjs-dist (already in project) to avoid extra dependency.
 */
export async function getPdfPageCount(data: ArrayBuffer): Promise<number> {
  return withPdfDocument(data, (pdf) => pdf.numPages);
}

/**
 * Renders a single PDF page to an image Blob.
 */
async function renderPage(
  pdf: PDFDocumentProxy,
  pageIndex: number,
  options: RenderOptions
): Promise<RenderResult> {
  // pdfjs uses 1-indexed pages
  const page = await pdf.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale: options.scale });

  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  try {
    await page.render({
      canvas,
      viewport,
      background: options.format === "jpeg" ? "white" : undefined,
    }).promise;

    const mimeType = `image/${options.format}`;
    const quality = options.format === "png" ? undefined : options.quality / 100;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error(`Failed to render page ${pageIndex + 1}`));
        },
        mimeType,
        quality
      );
    });

    const width = canvas.width;
    const height = canvas.height;

    return { blob, width, height, pageIndex };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
  }
}

/**
 * Renders selected PDF pages to image Blobs.
 * Loads PDF once, renders pages one at a time (memory-safe), then destroys the PDF document.
 * Calls onProgress after each page completes.
 */
export async function renderPagesToBlobs(
  data: ArrayBuffer,
  pageIndices: number[],
  options: RenderOptions,
  onProgress?: (progress: RenderProgress) => void
): Promise<RenderResult[]> {
  return withPdfDocument(data, async (pdf) => {
    const results: RenderResult[] = [];
    const total = pageIndices.length;
    for (let i = 0; i < total; i++) {
      results.push(await renderPage(pdf, pageIndices[i], options));
      onProgress?.({ current: i + 1, total });
    }
    return results;
  });
}
