import type { SqlLanguage } from "./dialects";

const MYSQL_DIALECTS = new Set<SqlLanguage>(["mysql", "mariadb", "tidb", "singlestoredb"]);
const DOLLAR_QUOTES = new Set<SqlLanguage>([
  "sql",
  "postgresql",
  "snowflake",
  "duckdb",
  "clickhouse",
]);
const BACKTICK_QUOTES = new Set<SqlLanguage>([
  "sql",
  "sqlite",
  "mysql",
  "mariadb",
  "tidb",
  "singlestoredb",
  "bigquery",
  "hive",
  "spark",
  "n1ql",
  "clickhouse",
]);
const NESTED_COMMENTS = new Set<SqlLanguage>([
  "sql",
  "postgresql",
  "transactsql",
  "db2i",
  "duckdb",
  "spark",
  "snowflake",
]);
const HASH_COMMENTS = new Set<SqlLanguage>([
  "mysql",
  "mariadb",
  "tidb",
  "singlestoredb",
  "bigquery",
  "n1ql",
  "clickhouse",
]);
const BACKSLASH_STRINGS = new Set<SqlLanguage>([
  "mysql",
  "mariadb",
  "tidb",
  "singlestoredb",
  "bigquery",
  "hive",
  "spark",
  "n1ql",
  "clickhouse",
]);
const WHITESPACE = /[ \t\r\n]+/y;
const IDENTIFIER_CHARACTER = /[\w$\u0080-\uFFFF]/;
const DOLLAR_TAG = /\$(?:[A-Za-z_\u0080-\uFFFF][\w\u0080-\uFFFF]*)?\$/y;
const SIGNIFICANT_COMMENT = /\/\*(?:[!+]|[A-Z]!)/iy;
const SQLITE_PARAMETER = /\$[\w$\u0080-\uFFFF]+(?:::[\w$\u0080-\uFFFF]*)*(?:\([^)]*\))?/y;
// Command-line directives and inline data can be sensitive to whitespace outside SQL tokens.
const SCRIPT_DIRECTIVE =
  /^[ \t]*(?:\\|\.[a-z]|:\w|\/[ \t]*$|(?:GO|DELIMITER|REM(?:ARK)?|PROMPT|DEFINE|UNDEFINE|SPOOL)(?:[ \t\r]|$))/im;

function blockCommentEnd(input: string, start: number, nested: boolean): number {
  if (!nested) {
    const end = input.indexOf("*/", start + 2);
    return end < 0 ? -1 : end + 2;
  }
  let depth = 1;
  for (let index = start + 2; index < input.length - 1; index++) {
    if (input.startsWith("/*", index)) {
      depth++;
      index++;
    } else if (input.startsWith("*/", index)) {
      depth--;
      if (depth === 0) return index + 2;
      index++;
    }
  }
  return -1;
}

function lineCommentEnd(input: string, start: number, language: SqlLanguage): number {
  // SQLite and MySQL-family line comments continue to LF, including any preceding CR.
  const closing = language === "sqlite" || MYSQL_DIALECTS.has(language) ? /\n/g : /[\r\n]/g;
  closing.lastIndex = start;
  return closing.exec(input)?.index ?? input.length;
}

function delimitedEnd(
  input: string,
  start: number,
  delimiter: string,
  doubled: boolean,
  backslash: boolean
): number {
  for (let index = start + delimiter.length; index < input.length; index++) {
    if (backslash && input[index] === "\\") {
      index++;
    } else if (input.startsWith(delimiter, index)) {
      if (!doubled || !input.startsWith(delimiter, index + delimiter.length)) {
        return index + delimiter.length;
      }
      index += delimiter.length * 2 - 1;
    }
  }
  return -1;
}

function quotedTokenEnd(input: string, start: number, language: SqlLanguage): number | undefined {
  const ch = input[start];
  const prefixBoundary = !IDENTIFIER_CHARACTER.test(input[start - 1] ?? "");
  if (ch === "$" && DOLLAR_QUOTES.has(language) && prefixBoundary) {
    DOLLAR_TAG.lastIndex = start;
    const delimiter = DOLLAR_TAG.exec(input)?.[0];
    if (delimiter && (language !== "snowflake" || delimiter === "$$")) {
      const end = input.indexOf(delimiter, start + delimiter.length);
      return end < 0 ? -1 : end + delimiter.length;
    }
  }
  if (language === "plsql" && prefixBoundary && /[nq]/i.test(ch)) {
    const prefix = /n?q'/iy;
    prefix.lastIndex = start;
    if (prefix.test(input)) {
      const openingCodePoint = input.codePointAt(prefix.lastIndex);
      if (openingCodePoint === undefined) return -1;
      const opening = String.fromCodePoint(openingCodePoint);
      if (/\s/.test(opening)) return -1;
      const closing =
        ({ "[": "]", "(": ")", "{": "}", "<": ">" } as Record<string, string>)[opening] ?? opening;
      const end = input.indexOf(closing + "'", prefix.lastIndex + opening.length);
      return end < 0 ? -1 : end + closing.length + 1;
    }
  }
  if (ch === "[") {
    if (language === "transactsql") return delimitedEnd(input, start, "]", true, false);
    if (language === "sqlite" || language === "sql") {
      const end = input.indexOf("]", start + 1);
      return end < 0 ? -1 : end + 1;
    }
  }
  if (ch === "$" && language === "sqlite" && prefixBoundary) {
    SQLITE_PARAMETER.lastIndex = start;
    if (SQLITE_PARAMETER.test(input)) {
      return input[SQLITE_PARAMETER.lastIndex] === "(" ? -1 : SQLITE_PARAMETER.lastIndex;
    }
  }
  if (ch === "$" && (language === "hive" || language === "spark") && input[start + 1] === "{") {
    const end = input.indexOf("}", start + 2);
    return end < 0 ? -1 : end + 1;
  }
  if (ch === "`") {
    return BACKTICK_QUOTES.has(language)
      ? delimitedEnd(input, start, ch, language !== "bigquery", language === "bigquery")
      : -1;
  }
  if (ch !== "'" && ch !== '"') return;

  const isBigQuery = language === "bigquery";
  const delimiter = isBigQuery && input.startsWith(ch.repeat(3), start) ? ch.repeat(3) : ch;
  const postgresEscape =
    (language === "postgresql" || language === "duckdb") &&
    ch === "'" &&
    /[eE]/.test(input[start - 1] ?? "") &&
    !IDENTIFIER_CHARACTER.test(input[start - 2] ?? "");
  const backslash =
    BACKSLASH_STRINGS.has(language) || postgresEscape || (language === "snowflake" && ch === "'");
  const doubled = !isBigQuery && language !== "hive" && language !== "spark" && language !== "n1ql";
  const end = delimitedEnd(input, start, delimiter, doubled, backslash);
  // SQL modes can interpret the same backslash-plus-quote as a different token boundary.
  if (
    end > 0 &&
    (MYSQL_DIALECTS.has(language) || language === "postgresql" || language === "sql") &&
    !postgresEscape &&
    input.slice(start, end).includes("\\")
  ) {
    const alternate = delimitedEnd(input, start, delimiter, doubled, !backslash);
    if (alternate !== end) return -1;
  }
  return end;
}

export function compressSql(input: string, language: SqlLanguage = "sql"): string {
  if (SCRIPT_DIRECTIVE.test(input) || (/\bCOPY\b/i.test(input) && /\bSTDIN\b/i.test(input))) {
    return input;
  }
  const output: string[] = [];
  let index = 0;
  let gapStart = 0;
  let previousWasQuote = false;
  while (index < input.length) {
    const start = index;
    WHITESPACE.lastIndex = start;
    if (WHITESPACE.test(input)) {
      index = WHITESPACE.lastIndex;
      continue;
    }

    const ch = input[start];
    const isLineComment =
      (ch === "#" && HASH_COMMENTS.has(language)) ||
      (input.startsWith("--", start) &&
        (!MYSQL_DIALECTS.has(language) || /[\x00-\x20\x7f]/.test(input[start + 2] ?? "")));
    let isSignificant = false;
    if (isLineComment) {
      index = lineCommentEnd(input, start + 1, language);
      if (input.startsWith("--+", start)) {
        // Keep the terminator of a hint so it cannot swallow the next token.
        if (input.startsWith("\r\n", index)) index += 2;
        else if (index < input.length) index++;
        isSignificant = true;
      }
    } else if (input.startsWith("/*", start)) {
      index = blockCommentEnd(input, start, NESTED_COMMENTS.has(language));
      if (index < 0) return input;
      SIGNIFICANT_COMMENT.lastIndex = start;
      isSignificant = SIGNIFICANT_COMMENT.test(input);
    }

    if (index !== start && !isSignificant) continue;

    const quoteEnd = index === start ? quotedTokenEnd(input, start, language) : undefined;
    if (quoteEnd === -1 || (ch === "\\" && index === start)) return input;
    if (gapStart < start && output.length) {
      const gap = input.slice(gapStart, start);
      // SQL string literal continuation can depend on the exact separator, including comments.
      output.push(previousWasQuote && quoteEnd !== undefined && /[\r\n]/.test(gap) ? gap : " ");
    }
    index = index !== start ? index : (quoteEnd ?? start + 1);
    output.push(input.slice(start, index));
    gapStart = index;
    previousWasQuote = quoteEnd !== undefined;
  }
  return output.join("");
}
