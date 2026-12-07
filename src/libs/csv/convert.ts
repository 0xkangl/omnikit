import { csvStringify } from "./csv-stringify";
import { csvParse } from "./csv-parse";
import { unflatten } from "./unflatten";

export type Format = "json" | "csv";

export interface ConvertResult {
  output: string;
  error?: string;
}

export interface ConvertOptions {
  indent?: number;
  delimiter?: string;
  unflatten?: boolean;
  inferTypes?: boolean;
}

function parseJsonInput(input: string): { data: Record<string, unknown>[]; error?: string } {
  try {
    const parsed = JSON.parse(input);
    if (Array.isArray(parsed)) {
      return { data: parsed };
    }
    return { data: [parsed] };
  } catch (e) {
    const msg = e instanceof SyntaxError ? e.message : "Invalid JSON";
    return { data: [], error: msg };
  }
}

export function convert(
  input: string,
  from: Format,
  to: Format,
  options?: ConvertOptions
): ConvertResult {
  if (!input.trim()) return { output: "" };

  let intermediate: Record<string, unknown>[];

  switch (from) {
    case "json": {
      const result = parseJsonInput(input);
      if (result.error) return { output: "", error: result.error };
      intermediate = result.data;
      break;
    }
    case "csv": {
      const result = csvParse(input, options?.delimiter, options?.inferTypes);
      if (result.errors.length > 0) {
        return { output: "", error: result.errors.join("; ") };
      }
      intermediate = result.data;
      break;
    }
  }

  return formatRecords(intermediate, to, options);
}

export function formatRecords(
  records: Record<string, unknown>[],
  to: Format,
  options?: ConvertOptions
): ConvertResult {
  try {
    if (to === "csv") return { output: csvStringify(records, options?.delimiter) };
    const data = options?.unflatten ? records.map((item) => unflatten(item, options.inferTypes)) : records;
    return { output: JSON.stringify(data, null, options?.indent ?? 2) };
  } catch (error) {
    return { output: "", error: error instanceof Error ? error.message : String(error) };
  }
}
