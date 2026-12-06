import { csvParse } from "./csv-parse";
import { csvStringify } from "./csv-stringify";
import { markdownTableParse, markdownTableStringify, type ColumnAlignment } from "./markdown-table";

export type { ColumnAlignment };

export type CsvMdFormat = "csv" | "markdown";

export interface CsvMdConvertOptions {
  delimiter?: string;
  alignment?: ColumnAlignment;
}

export interface CsvMdConvertResult {
  output: string;
  error?: string;
}

export function csvMdConvert(
  input: string,
  from: CsvMdFormat,
  to: CsvMdFormat,
  options?: CsvMdConvertOptions
): CsvMdConvertResult {
  if (!input.trim()) return { output: "" };

  const delimiter = options?.delimiter;
  const alignment = options?.alignment;

  if (from === "csv" && to === "markdown") {
    const parsed = csvParse(input, delimiter, false);
    if (parsed.errors.length > 0) {
      return { output: "", error: parsed.errors.join("; ") };
    }
    const alignments = alignment ? parsed.headers.map(() => alignment) : undefined;
    const output = markdownTableStringify(parsed.data, {
      alignment: alignments,
      headers: parsed.headers,
    });
    return { output };
  }

  if (from === "markdown" && to === "csv") {
    const parsed = markdownTableParse(input, false);
    if (parsed.errors.length > 0) {
      return { output: "", error: parsed.errors.join("; ") };
    }
    const output = csvStringify(parsed.data, delimiter, parsed.headers);
    return { output };
  }

  return { output: "", error: "Unsupported conversion direction" };
}
