import { beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { getPdfPageCount } from "../render";
import { DPI_PRESETS, CUSTOM_DPI_MIN, CUSTOM_DPI_MAX, DPI_BASE } from "../types";

describe("DPI presets", () => {
  it("should have 4 presets", () => {
    expect(DPI_PRESETS).toHaveLength(4);
  });

  it("should have scales 1.0, 2.0, 3.0, 4.0", () => {
    expect(DPI_PRESETS.map((p) => p.scale)).toEqual([1.0, 2.0, 3.0, 4.0]);
  });

  it("should have correct labels", () => {
    expect(DPI_PRESETS.map((p) => p.label)).toEqual(["preview", "standard", "high", "print"]);
  });
});

describe("DPI constants", () => {
  it("CUSTOM_DPI_MIN should be 72", () => {
    expect(CUSTOM_DPI_MIN).toBe(72);
  });

  it("CUSTOM_DPI_MAX should be 600", () => {
    expect(CUSTOM_DPI_MAX).toBe(600);
  });

  it("DPI_BASE should be 72", () => {
    expect(DPI_BASE).toBe(72);
  });
});

describe("getPdfPageCount", () => {
  let onePagePdf: ArrayBuffer;

  beforeAll(async () => {
    const pdf = await PDFDocument.create();
    pdf.addPage();
    onePagePdf = new Uint8Array(await pdf.save()).buffer;
  });

  it("should return page count for a valid 1-page PDF", async () => {
    expect(await getPdfPageCount(onePagePdf.slice(0))).toBe(1);
  });

  it("should throw for an invalid PDF", async () => {
    await expect(getPdfPageCount(new ArrayBuffer(10))).rejects.toThrow();
  });

  it("should not detach the original ArrayBuffer", async () => {
    const original = onePagePdf.slice(0);
    await getPdfPageCount(original);
    expect(original.byteLength).toBe(onePagePdf.byteLength);
  });
});
