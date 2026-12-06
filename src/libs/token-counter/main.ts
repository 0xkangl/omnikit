import { encode } from "gpt-tokenizer/encoding/o200k_base";
import vocabulary from "gpt-tokenizer/bpeRanks/o200k_base";

export interface TokenInfo {
  id: number;
  text: string;
}

export interface TokenResult {
  tokenCount: number;
  charCount: number;
  tokens: TokenInfo[];
}

export const CONTEXT_WINDOW = 128_000;

export function tokenize(text: string, displayLimit = Infinity): TokenResult {
  if (!text) {
    return { tokenCount: 0, charCount: 0, tokens: [] };
  }

  const ids = encode(text, { disallowedSpecial: new Set() });
  const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
  const tokens: TokenInfo[] = [];
  for (let i = 0; i < Math.min(displayLimit, ids.length); i++) {
    const id = ids[i];
    const entry = vocabulary[id];
    const fragment =
      typeof entry === "string" ? entry : decoder.decode(Uint8Array.from(entry), { stream: true });
    tokens.push({ id, text: fragment });
  }

  return {
    tokenCount: ids.length,
    charCount: text.length,
    tokens,
  };
}

export function tokenBytes(id: number): Uint8Array {
  const entry = vocabulary[id];
  return typeof entry === "string" ? new TextEncoder().encode(entry) : Uint8Array.from(entry);
}
