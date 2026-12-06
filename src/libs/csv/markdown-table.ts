import { flatten } from "./flatten";

export interface MarkdownParseResult {
  data: Record<string, unknown>[];
  errors: string[];
  alignments?: ColumnAlignment[];
  headers?: string[];
}

export type ColumnAlignment = "left" | "center" | "right" | "none";

export interface MarkdownStringifyOptions {
  alignment?: ColumnAlignment[];
  headers?: string[];
}

const MAX_ALIGNMENT_WIDTH = 80;
const SEPARATOR_RE = /^\s*\|?\s*[-:]+[-|\s:]*\s*\|?\s*$/;

/**
 * Auto-type a cell value: numeric strings → number, "true"/"false" → boolean.
 */
function autoType(value: string): unknown {
  const trimmed = value.trim();
  if (trimmed === "") return "";
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null") return null;
  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== "") return num;
  return trimmed;
}

function parseLine(line: string): string[] {
  const cells: string[] = [];
  let value = "";
  const source = line.trim();
  let endedWithDivider = false;
  for (let i = source.startsWith("|") ? 1 : 0; i < source.length; i++) {
    const char = source[i];
    endedWithDivider = char === "|";
    if (endedWithDivider) {
      cells.push(value.trim());
      value = "";
    } else if (char === "\\" && (source[i + 1] === "|" || source[i + 1] === "\\")) {
      value += source[++i];
    } else {
      value += char;
    }
  }
  if (!endedWithDivider) cells.push(value.trim());
  return cells.map((cell) =>
    cell.replace(/&#10;|&#13;|&amp;/g, (entity) =>
      entity === "&#10;" ? "\n" : entity === "&#13;" ? "\r" : "&"
    )
  );
}

function detectAlignment(cell: string): ColumnAlignment {
  const trimmed = cell.trim();
  const hasLeftColon = trimmed.startsWith(":");
  const hasRightColon = trimmed.endsWith(":");
  if (hasLeftColon && hasRightColon) return "center";
  if (hasRightColon) return "right";
  if (hasLeftColon) return "left";
  return "none";
}

/**
 * Parse a Markdown Table string into a JSON object array.
 */
export function markdownTableParse(input: string, dynamicTyping = true): MarkdownParseResult {
  if (!input.trim()) return { data: [], errors: [] };

  const lines = input.split("\n");
  const tableLines = lines.filter((l) => l.includes("|"));

  if (tableLines.length === 0) {
    return { data: [], errors: ["Cannot detect Markdown table format"] };
  }

  let headerLine: string | null = null;
  const dataLines: string[] = [];
  let headerFound = false;
  let separatorLine: string | null = null;

  for (const line of tableLines) {
    if (!headerFound) {
      if (SEPARATOR_RE.test(line)) continue;
      headerLine = line;
      headerFound = true;
    } else if (!separatorLine) {
      if (!SEPARATOR_RE.test(line)) {
        continue;
      }
      separatorLine = line;
    } else {
      dataLines.push(line);
    }
  }

  if (!headerLine || !separatorLine) {
    return { data: [], errors: ["Cannot detect Markdown table format"] };
  }

  const headers = parseLine(headerLine);
  const data: Record<string, unknown>[] = [];

  for (const dl of dataLines) {
    const cells = parseLine(dl);
    const obj: Record<string, unknown> = Object.create(null);
    for (let i = 0; i < headers.length; i++) {
      const value = cells[i] ?? "";
      obj[headers[i]] = dynamicTyping ? autoType(value) : value;
    }
    data.push(obj);
  }

  let alignments: ColumnAlignment[] | undefined;
  if (separatorLine) {
    const sepCells = parseLine(separatorLine);
    alignments = sepCells.map((cell) => detectAlignment(cell));
  }

  return { data, errors: [], alignments, headers };
}

/**
 * Convert a JSON object array to a Markdown Table string.
 * Limit alignment padding so one long field does not inflate every other row.
 */
export function markdownTableStringify(
  data: Record<string, unknown>[],
  options?: MarkdownStringifyOptions
): string {
  if (data.length === 0 && !options?.headers?.length) return "";

  const flat = data.map((obj) => flatten(obj));
  const keySet = new Set(options?.headers);
  const keys = Array.from(keySet);
  for (const obj of flat) {
    for (const key of Object.keys(obj)) {
      if (!keySet.has(key)) {
        keySet.add(key);
        keys.push(key);
      }
    }
  }

  const toStr = (v: unknown): string => {
    if (v === null || v === undefined) return "";
    if (typeof v === "boolean") return v ? "true" : "false";
    return String(v);
  };

  const escapeCell = (value: string) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("\\", "\\\\")
      .replaceAll("|", "\\|")
      .replaceAll("\r", "&#13;")
      .replaceAll("\n", "&#10;");
  const headerRow = keys.map(escapeCell);
  const rows = flat.map((obj) => keys.map((k) => escapeCell(toStr(obj[k]))));

  const widths = headerRow.map((key) => Math.min(MAX_ALIGNMENT_WIDTH, key.length));
  for (const row of rows) {
    row.forEach((cell, i) => {
      widths[i] = Math.min(MAX_ALIGNMENT_WIDTH, Math.max(widths[i], cell.length));
    });
  }

  const pad = (value: string, width: number): string => value.padEnd(width, " ");

  function separatorCell(width: number, align?: ColumnAlignment): string {
    const dashes = "-".repeat(Math.max(width, 3));
    switch (align) {
      case "left":
        return ":" + dashes.slice(1);
      case "center":
        return ":" + "-".repeat(Math.max(width - 2, 3)) + ":";
      case "right":
        return "-".repeat(Math.max(width - 1, 3)) + ":";
      case "none":
      default:
        return dashes;
    }
  }

  const lines: string[] = [];

  lines.push("| " + headerRow.map((h, i) => pad(h, widths[i])).join(" | ") + " |");
  const alignments = options?.alignment;
  lines.push("| " + widths.map((w, i) => separatorCell(w, alignments?.[i])).join(" | ") + " |");
  for (const row of rows) {
    lines.push("| " + row.map((cell, i) => pad(cell, widths[i])).join(" | ") + " |");
  }

  return lines.join("\n");
}
