import { format as sqlFormat } from "sql-formatter";
import type { SqlLanguage } from "./dialects";

export interface FormatOptions {
  language: SqlLanguage;
  tabWidth: number;
  useTabs: boolean;
  keywordCase: "upper" | "lower" | "preserve";
  functionCase: "upper" | "lower" | "preserve";
  indentStyle: "standard";
  linesBetweenQueries: number;
}

export function formatSql(input: string, options: FormatOptions): string {
  if (!input.trim()) return "";
  return sqlFormat(input, {
    language: options.language,
    tabWidth: options.tabWidth,
    useTabs: options.useTabs,
    keywordCase: options.keywordCase,
    functionCase: options.functionCase,
    indentStyle: options.indentStyle,
    linesBetweenQueries: options.linesBetweenQueries,
  });
}

export { compressSql } from "./compress";
