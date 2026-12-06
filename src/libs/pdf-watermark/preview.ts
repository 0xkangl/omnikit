import { renderPageThumbnail } from "../pdf-split/thumbnail";

export async function renderPreview(
  data: ArrayBuffer,
  maxWidth = 600,
  maxHeight = 800
): Promise<string> {
  return renderPageThumbnail(data, 0, maxWidth, maxHeight);
}
