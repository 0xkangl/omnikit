import Papa from "papaparse";

export interface CsvParseResult {
  data: Record<string, unknown>[];
  errors: string[];
  headers: string[];
}

/**
 * Parse a CSV string into a JSON object array using papaparse.
 * - First row = column headers (trimmed).
 * - Auto-detects delimiter (comma, tab, semicolon, pipe) unless `delimiter` is provided.
 * - Type inference is optional; the library default preserves existing callers.
 * - Strips UTF-8 BOM if present.
 */
export function csvParse(csv: string, delimiter?: string, inferTypes = true): CsvParseResult {
  // Papa uses plain objects and reserves __parsed_extra. Escape potentially
  // special column names before it constructs rows, including the escape prefix.
  const escapes = new Map<string, string>();
  const result = Papa.parse<Record<string, unknown>>(csv, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: inferTypes,
    transformHeader(header: string) {
      const key = header.trim();
      if (!key.startsWith("~") && key !== "__proto__" && key !== "__parsed_extra") return key;
      const escaped = "~" + key;
      escapes.set(escaped, key);
      return escaped;
    },
    ...(delimiter ? { delimiter } : {}),
  });

  const errors = result.errors
    .filter((e) => e.code !== "UndetectableDelimiter")
    .map((e) => `Row ${e.row ?? "?"}: ${e.message}`);

  return {
    headers: (result.meta.fields ?? []).map((key) => escapes.get(key) ?? key),
    data:
      escapes.size === 0
        ? result.data
        : result.data.map((row) =>
            Object.fromEntries(
              Object.entries(row).map(([key, value]) => [escapes.get(key) ?? key, value])
            )
          ),
    errors,
  };
}
