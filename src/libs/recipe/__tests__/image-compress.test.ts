// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../steps/index";
import { executeBatch } from "../../batch/engine";
import { createZipFromResults } from "../../batch/output";
import { executePipeline } from "../engine";
import { STEP_REGISTRY } from "../registry";
import { unzipSync } from "fflate";

const png = "data:image/png;base64,AA==";
const webp = "data:image/webp;base64,AA==";
const jpeg = "data:image/jpeg;base64,AA==";

beforeEach(() => {
  vi.stubGlobal("createImageBitmap", async () => ({ width: 1, height: 1, close() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({
        drawImage() {},
        fillRect() {},
      }) as unknown as CanvasRenderingContext2D
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback, type) => {
    callback(new Blob([new Uint8Array([0])], { type }));
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function runRecipe(content: string, params: Record<string, string>) {
  return executePipeline(
    content,
    "image",
    [{ stepId: "image-compress", enabled: true, params }],
    STEP_REGISTRY
  );
}

describe("workflow image compression", () => {
  it("keeps PNG for an existing recipe without a conversion option", async () => {
    const result = await runRecipe(png, { quality: "65" });
    expect(result.finalOutput).toBe(png);
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/png",
      undefined
    );
  });

  it("uses WebP quality when a recipe explicitly converts PNG", async () => {
    const result = await runRecipe(png, { quality: "65", convertPngToWebp: "true" });
    expect(result.finalOutput).toBe(webp);
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/webp",
      0.65
    );
  });

  it("reports when the browser cannot perform an explicit WebP conversion", async () => {
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementationOnce((callback) => {
      callback(new Blob([new Uint8Array([0])], { type: "image/png" }));
    });
    const result = await runRecipe(png, { convertPngToWebp: "true" });
    expect(result.steps[0]?.result).toEqual({ ok: false, error: "webpEncodingUnsupported" });
  });

  it("keeps the other supported output formats with PNG conversion enabled", async () => {
    for (const input of [jpeg, webp]) {
      const result = await runRecipe(input, { convertPngToWebp: "true" });
      expect(result.finalOutput).toBe(input);
    }
  });

  it.each([
    [{}, "png"],
    [{ convertPngToWebp: "true" }, "webp"],
  ] satisfies [Record<string, string>, string][])(
    "exports a correctly named Batch archive entry for %o",
    async (stepParams, extension) => {
      const inputs = [
        { id: "file", type: "image" as const, name: "input.png", content: png, size: 1 },
      ];
      const results = await executeBatch({ stepId: "image-compress", stepParams }, inputs);
      const zip = await createZipFromResults(results, "{base}-compressed", inputs);
      const bytes = new Uint8Array(await zip.arrayBuffer());
      expect(Object.keys(unzipSync(bytes))).toEqual([`input-compressed.${extension}`]);
    }
  );
});
