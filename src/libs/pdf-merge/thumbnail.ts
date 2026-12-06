import { renderPageThumbnail } from "../pdf-split/thumbnail";

export async function renderThumbnail(
  data: ArrayBuffer,
  maxWidth = 120,
  maxHeight = 160
): Promise<string> {
  return renderPageThumbnail(data, 0, maxWidth, maxHeight);
}
