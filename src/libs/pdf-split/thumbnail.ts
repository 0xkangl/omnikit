import type { PDFDocumentProxy } from "pdfjs-dist";
import { withPdfDocument } from "../pdf/document";

async function renderThumbnail(
  pdf: PDFDocumentProxy,
  pageIndex: number,
  maxWidth: number,
  maxHeight: number
) {
  const page = await pdf.getPage(pageIndex + 1);
  const { width, height } = page.getViewport({ scale: 1 });
  const scale = Math.min(maxWidth / width, maxHeight / height);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  try {
    await page.render({ canvas, viewport }).promise;
    return { url: canvas.toDataURL("image/png"), width, height };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
  }
}

export async function renderPageThumbnail(
  data: ArrayBuffer,
  pageIndex: number,
  maxWidth = 120,
  maxHeight = 160
): Promise<string> {
  return withPdfDocument(
    data,
    async (pdf) => (await renderThumbnail(pdf, pageIndex, maxWidth, maxHeight)).url
  );
}

export async function renderPageThumbnails(
  data: ArrayBuffer,
  onThumbnail: (index: number, thumbnail: { url: string; width: number; height: number }) => void,
  signal: AbortSignal
): Promise<void> {
  await withPdfDocument(data, async (pdf) => {
    let nextIndex = 0;
    async function renderNext() {
      while (!signal.aborted && nextIndex < pdf.numPages) {
        const index = nextIndex++;
        try {
          const thumbnail = await renderThumbnail(pdf, index, 120, 160);
          if (!signal.aborted) onThumbnail(index, thumbnail);
        } catch {
          // A missing preview must not prevent selecting other pages.
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, pdf.numPages) }, renderNext));
  });
}
