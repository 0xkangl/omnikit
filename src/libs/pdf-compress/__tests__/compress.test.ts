import { describe, it, expect, vi } from "vitest";
import { compressPdf, validatePdfBuffer, mapQuality, SCALE_FACTOR } from "../compress";

describe("validatePdfBuffer", () => {
  it("accepts a valid PDF header", () => {
    const data = new TextEncoder().encode("%PDF-1.7 rest of file...").buffer;
    expect(() => validatePdfBuffer(data)).not.toThrow();
  });

  it("throws on empty buffer", () => {
    expect(() => validatePdfBuffer(new ArrayBuffer(0))).toThrow("Invalid PDF: empty buffer");
  });

  it("throws on non-PDF data", () => {
    const data = new TextEncoder().encode("Hello, world!").buffer;
    expect(() => validatePdfBuffer(data)).toThrow("Invalid PDF: not a valid PDF file");
  });

  it("throws on a buffer that starts with wrong magic bytes", () => {
    const data = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]).buffer; // PNG header
    expect(() => validatePdfBuffer(data)).toThrow("Invalid PDF: not a valid PDF file");
  });
});

describe("mapQuality", () => {
  it("maps 1 to 0.01", () => {
    expect(mapQuality(1)).toBeCloseTo(0.01, 2);
  });

  it("maps 100 to 1.0", () => {
    expect(mapQuality(100)).toBe(1);
  });

  it("maps 75 to 0.75", () => {
    expect(mapQuality(75)).toBe(0.75);
  });

  it("maps 50 to 0.50", () => {
    expect(mapQuality(50)).toBe(0.5);
  });

  it("clamps values below 1 to 0.01", () => {
    expect(mapQuality(0)).toBeCloseTo(0.01, 2);
    expect(mapQuality(-10)).toBeCloseTo(0.01, 2);
  });

  it("clamps values above 100 to 1.0", () => {
    expect(mapQuality(150)).toBe(1);
  });
});

describe("SCALE_FACTOR", () => {
  it("equals 150/72 (render DPI / PDF DPI)", () => {
    expect(SCALE_FACTOR).toBeCloseTo(150 / 72, 4);
  });
});

it("rejects the whole compression when a later page fails, preserving the original page set", async () => {
  const pdfLib = await import("pdf-lib");
  const pdfReader = await import("../../pdf/document");
  const jpeg = Object.create(null);
  const result = await pdfLib.PDFDocument.create();
  vi.spyOn(pdfLib.PDFDocument, "create").mockResolvedValue(result);
  vi.spyOn(result, "embedJpg").mockResolvedValue(jpeg);
  vi.spyOn(result, "addPage").mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as import("pdf-lib").PDFPage);
  vi.spyOn(pdfReader, "withPdfDocument").mockImplementation(async (_data, read) =>
    read({
      numPages: 2,
      getPage: async (page: number) => {
        if (page === 2) throw new Error("Page 2 cannot be read");
        return {
          getViewport: () => ({ width: 10, height: 10 }),
          render: () => ({ promise: Promise.resolve() }),
        };
      },
    } as unknown as import("pdfjs-dist").PDFDocumentProxy)
  );
  vi.stubGlobal("document", {
    createElement: () => ({ toBlob: (cb: BlobCallback) => cb(new Blob(["image"])) }),
  });
  try {
    await expect(compressPdf(new TextEncoder().encode("%PDF-1.7").buffer, 75)).rejects.toThrow(
      "Page 2 cannot be read"
    );
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
