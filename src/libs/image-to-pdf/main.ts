import {
  PDFDocument,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
} from "pdf-lib";

// --- Types ---

export type PageLayout = "fit" | "fill" | "grid-2" | "grid-4" | "grid-6" | "grid-9";
export type PageSize = "a4" | "letter" | "auto";
export type Orientation = "portrait" | "landscape";
export type Margin = "none" | "small" | "medium" | "large";
export type Alignment = "center" | "top-left";

export interface ImagesToPdfOptions {
  pageSize: PageSize;
  orientation: Orientation;
  layout: PageLayout;
  margin: Margin;
  alignment: Alignment;
}

export interface ImageInput {
  data: ArrayBuffer;
  width: number;
  height: number;
  format: "jpg" | "png";
}

// --- Constants ---

const PAGE_SIZES = {
  a4: { w: 595, h: 842 },
  letter: { w: 612, h: 792 },
} as const;

const MARGIN_PT: Record<Margin, number> = {
  none: 0,
  small: 10,
  medium: 20,
  large: 40,
};

const GRID_GAP = 4; // pts between grid cells

// --- Helpers ---

/** Resolve page dimensions based on size, orientation, and first image (for auto). */
function resolvePageSize(
  size: PageSize,
  orient: Orientation,
  firstImage: Pick<ImageInput, "width" | "height"> | undefined
): { w: number; h: number } {
  if (size === "auto" && firstImage) {
    const base = { w: firstImage.width, h: firstImage.height };
    return orient === "landscape" ? { w: base.h, h: base.w } : base;
  }
  const base = PAGE_SIZES[size === "auto" ? "a4" : size];
  return orient === "landscape" ? { w: base.h, h: base.w } : { w: base.w, h: base.h };
}

/** Scale image dimensions to fit within available area (proportional). */
function fitIn(iw: number, ih: number, aw: number, ah: number): { w: number; h: number } {
  const s = Math.min(aw / iw, ah / ih);
  return { w: iw * s, h: ih * s };
}

/** Scale image dimensions to cover available area (proportional, center-crop). */
function coverOf(iw: number, ih: number, aw: number, ah: number): { w: number; h: number } {
  const s = Math.max(aw / iw, ah / ih);
  return { w: iw * s, h: ih * s };
}

/** Get grid dimensions (cols × rows) for a grid layout. */
function gridDims(layout: PageLayout): { cols: number; rows: number } | null {
  switch (layout) {
    case "grid-2":
      return { cols: 1, rows: 2 };
    case "grid-4":
      return { cols: 2, rows: 2 };
    case "grid-6":
      return { cols: 2, rows: 3 };
    case "grid-9":
      return { cols: 3, rows: 3 };
    default:
      return null;
  }
}

function insetScale(size: number, cells: number, insets: number): number {
  // Reserve one point per cell, or half this axis when the page is even smaller.
  const budget = size - Math.min(cells, size / 2);
  return insets <= budget ? 1 : budget / insets;
}

export function resolvePageLayout(
  options: Pick<ImagesToPdfOptions, "pageSize" | "orientation" | "layout" | "margin">,
  firstImage: Pick<ImageInput, "width" | "height"> | undefined
) {
  const { pageSize, orientation, layout, margin } = options;
  const { w, h } = resolvePageSize(pageSize, orientation, firstImage);
  const grid = gridDims(layout);
  const { cols, rows } = grid ?? { cols: 1, rows: 1 };
  const requestedMargin = MARGIN_PT[margin];
  const requestedGap = grid ? GRID_GAP : 0;
  const scale = Math.min(
    insetScale(w, cols, 2 * requestedMargin + (cols - 1) * requestedGap),
    insetScale(h, rows, 2 * requestedMargin + (rows - 1) * requestedGap)
  );
  const m = requestedMargin * scale;
  return {
    w,
    h,
    grid,
    perPage: cols * rows,
    area: { x: m, y: m, w: w - 2 * m, h: h - 2 * m },
    margin: m,
    gap: requestedGap * scale,
    adjusted: scale < 1,
  };
}

type PageLayoutGeometry = ReturnType<typeof resolvePageLayout>;

/** Position image within available area based on alignment. PDF y-axis starts at bottom. */
function position(
  sw: number,
  sh: number,
  area: { x: number; y: number; w: number; h: number },
  align: Alignment
): { x: number; y: number } {
  if (align === "top-left") {
    // Top-left in PDF coords: top = area.y + area.height - imageHeight
    return { x: area.x, y: area.y + area.h - sh };
  }
  // Center: center both horizontally and vertically
  return {
    x: area.x + (area.w - sw) / 2,
    y: area.y + (area.h - sh) / 2,
  };
}

// --- Embedding ---

/** Embed an image into a PDFDocument. Uses data.slice(0) to prevent buffer detach. */
async function embedImage(doc: PDFDocument, img: ImageInput) {
  const bytes = new Uint8Array(img.data.slice(0));
  return img.format === "jpg" ? doc.embedJpg(bytes) : doc.embedPng(bytes);
}

// --- Layout Drawing ---

/** Draw a single image in fit mode (proportionally scaled to fit, positioned by alignment). */
function drawFit(
  page: ReturnType<PDFDocument["addPage"]>,
  image: Awaited<ReturnType<typeof embedImage>>,
  img: ImageInput,
  area: PageLayoutGeometry["area"],
  alignment: Alignment
) {
  const { w: sw, h: sh } = fitIn(img.width, img.height, area.w, area.h);
  const pos = position(sw, sh, area, alignment);
  page.drawImage(image, { x: pos.x, y: pos.y, width: sw, height: sh });
}

/** Draw a single image in fill mode (scaled to cover, center-cropped by page boundary). */
function drawFill(
  page: ReturnType<PDFDocument["addPage"]>,
  image: Awaited<ReturnType<typeof embedImage>>,
  img: ImageInput,
  area: PageLayoutGeometry["area"]
) {
  const { w: sw, h: sh } = coverOf(img.width, img.height, area.w, area.h);
  page.pushOperators(
    pushGraphicsState(),
    rectangle(area.x, area.y, area.w, area.h),
    clip(),
    endPath()
  );
  const x = area.x + (area.w - sw) / 2;
  const y = area.y + (area.h - sh) / 2;
  page.drawImage(image, { x, y, width: sw, height: sh });
  page.pushOperators(popGraphicsState());
}

/** Draw multiple images in grid mode (N equal cells with gap). */
function drawGrid(
  page: ReturnType<PDFDocument["addPage"]>,
  embedded: { image: Awaited<ReturnType<typeof embedImage>>; img: ImageInput }[],
  cols: number,
  rows: number,
  area: PageLayoutGeometry["area"],
  gap: number
) {
  const cellW = (area.w - (cols - 1) * gap) / cols;
  const cellH = (area.h - (rows - 1) * gap) / rows;

  for (let i = 0; i < embedded.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cellX = area.x + col * (cellW + gap);
    // PDF y-axis: top row starts at top of available area
    const cellY = area.y + area.h - (row + 1) * cellH - row * gap;

    const { w: sw, h: sh } = fitIn(embedded[i].img.width, embedded[i].img.height, cellW, cellH);
    // Center image within cell
    const x = cellX + (cellW - sw) / 2;
    const y = cellY + (cellH - sh) / 2;
    page.drawImage(embedded[i].image, { x, y, width: sw, height: sh });
  }
}

// --- Main Function ---

/** Convert an array of preprocessed images into a single PDF. */
export async function imagesToPdf(
  images: ImageInput[],
  options: ImagesToPdfOptions
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error("No images provided");
  }

  const pdfDoc = await PDFDocument.create();
  const { w, h, perPage, grid, area, gap } = resolvePageLayout(options, images[0]);

  for (let i = 0; i < images.length; i += perPage) {
    const chunk = images.slice(i, i + perPage);
    const page = pdfDoc.addPage([w, h]);

    // Embed all images in this chunk
    const embedded = await Promise.all(
      chunk.map(async (img) => ({
        img,
        image: await embedImage(pdfDoc, img),
      }))
    );

    if (options.layout === "fill") {
      for (const { img, image } of embedded) {
        drawFill(page, image, img, area);
      }
    } else if (options.layout === "fit" || !grid) {
      // fit mode: one image per page (chunk.length === 1 when perPage === 1)
      for (const { img, image } of embedded) {
        drawFit(page, image, img, area, options.alignment);
      }
    } else {
      // grid mode
      drawGrid(page, embedded, grid.cols, grid.rows, area, gap);
    }
  }

  return pdfDoc.save();
}

// Re-export constants for testing and preview
export { PAGE_SIZES, MARGIN_PT, GRID_GAP };
