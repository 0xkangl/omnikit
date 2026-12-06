import { imageOutputFilename } from "../image/meta";
import type { BatchResultItem } from "./types";

export function applyFilenameTemplate(template: string, filename: string): string {
  const dotIndex = filename.lastIndexOf(".");
  const base = dotIndex > 0 ? filename.slice(0, dotIndex) : filename;
  return template.replace(/\{(name|base)\}/g, (_, key) => (key === "name" ? filename : base));
}

export function mergeTextResults(results: BatchResultItem[]): string {
  return results
    .filter((r) => r.status === "success" && r.output !== undefined)
    .map((r) => r.output!)
    .join("\n");
}

export async function createZipFromResults(
  results: BatchResultItem[],
  filenameTemplate: string,
  inputs: { id: string; name: string }[]
): Promise<Blob> {
  const fflate = await import("fflate");
  const files: Record<string, Uint8Array> = Object.create(null);
  const names = new Map(inputs.map((input) => [input.id, input.name]));
  for (const result of results) {
    if (result.status !== "success" || result.output === undefined) continue;
    const inputName = names.get(result.id);
    let name = inputName
      ? applyFilenameTemplate(filenameTemplate, inputName)
      : `output-${result.id}.txt`;
    name = name.replace(/[/\\]/g, "_");
    const isImage =
      result.output.startsWith("data:image/") && /^data:[^,]+;base64,/.test(result.output);
    if (isImage) name = imageOutputFilename(name, result.output);
    if (Object.hasOwn(files, name)) {
      const dot = name.lastIndexOf(".");
      const base = dot > 0 ? name.slice(0, dot) : name;
      const extension = dot > 0 ? name.slice(dot) : "";
      let index = 2;
      do {
        name = `${base} (${index++})${extension}`;
      } while (Object.hasOwn(files, name));
    }
    if (isImage) {
      const base64 = result.output.split(",")[1];
      files[name] = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    } else {
      files[name] = new TextEncoder().encode(result.output);
    }
  }
  const zipped = fflate.zipSync(files);
  return new Blob([zipped.buffer as ArrayBuffer], { type: "application/zip" });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
