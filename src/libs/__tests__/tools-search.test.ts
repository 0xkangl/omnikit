import { describe, it, expect } from "vitest";
import { searchTools } from "../tools-search";
import type { ToolCard } from "../tools";

function makeCard(overrides: Partial<ToolCard> & { key?: string }): ToolCard & { key?: string } {
  return {
    path: overrides.path ?? "/test",
    title: overrides.title ?? "Test Tool",
    description: overrides.description ?? "A test tool",
    icon: (() => null) as any,
    searchTerms: overrides.searchTerms ?? "",
    key: overrides.key,
  } as ToolCard & { key?: string };
}

const TOOLS = [
  makeCard({
    path: "/json",
    title: "JSON Format / Compress",
    key: "json",
    description: "Format, compress, and validate JSON online.",
  }),
  makeCard({
    path: "/jwt",
    title: "JWT",
    key: "jwt",
    description: "Encode, decode, and verify JSON Web Tokens.",
  }),
  makeCard({
    path: "/base64",
    title: "Base64 Encode/Decode",
    key: "base64",
    description: "Encode and decode Base64 strings.",
  }),
  makeCard({
    path: "/cipher",
    title: "Text Encrypt/Decrypt",
    key: "cipher",
    description: "Encrypt and decrypt text using AES, DES.",
  }),
  makeCard({
    path: "/hashing",
    title: "Text Hashing",
    key: "hashing",
    description: "Generate MD5, SHA-256, SHA-512 hashes.",
  }),
  makeCard({
    path: "/csv",
    title: "CSV Tools",
    key: "csv",
    description: "Preview, edit, and convert spreadsheet data.",
  }),
  makeCard({
    path: "/numbase",
    title: "Number Base Converter",
    key: "numbase",
    description: "Convert between binary, octal, decimal, and hexadecimal.",
    searchTerms: "radix converter",
  }),
];

describe("searchTools", () => {
  it("returns all tools when query is empty", () => {
    expect(searchTools("", TOOLS)).toHaveLength(TOOLS.length);
  });

  it("returns all tools when query is whitespace", () => {
    expect(searchTools("   ", TOOLS)).toHaveLength(TOOLS.length);
  });

  it("finds tools by title", () => {
    const results = searchTools("json", TOOLS);
    const paths = results.map((r) => r.path);
    expect(paths).toContain("/json");
  });

  it("finds tools by key", () => {
    const results = searchTools("jwt", TOOLS);
    const paths = results.map((r) => r.path);
    expect(paths).toContain("/jwt");
  });

  it("finds tools by description", () => {
    const results = searchTools("spreadsheet", TOOLS);
    const paths = results.map((r) => r.path);
    expect(paths).toContain("/csv");
  });

  it("finds tools by a fuzzy match on an English alias", () => {
    const results = searchTools("rdx", TOOLS);
    const paths = results.map((r) => r.path);
    expect(paths).toContain("/numbase");
  });

  it("title match ranks higher than description match", () => {
    const results = searchTools("hash", TOOLS);
    expect(results[0].path).toBe("/hashing");
  });

  it("returns empty array when nothing matches", () => {
    const results = searchTools("zzzzznonexistent", TOOLS);
    expect(results).toHaveLength(0);
  });
});
