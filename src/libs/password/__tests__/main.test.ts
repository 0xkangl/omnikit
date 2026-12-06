import { describe, it, expect } from "vitest";
import {
  generate,
  characters_symbols,
  symbols_common_1,
  symbols_common_2,
  random_uppercase_checked,
  random_lowercase_checked,
  random_numbers_checked,
  random_symbols_checked,
  memorable_full_words_checked,
} from "../main";

// 筛出密码中的符号字符(非字母数字)
function pickSymbols(password: string): string[] {
  return password.split("").filter((ch) => !/[a-zA-Z0-9]/.test(ch));
}

describe("generate with custom symbols", () => {
  it("only uses symbols from the custom set (symbols-only mask)", () => {
    const customSet = "!@#";
    const [password] = generate("Random", random_symbols_checked, 64, customSet);
    expect(password).toHaveLength(64);
    for (const ch of password) {
      expect(customSet).toContain(ch);
    }
  });

  it("only uses symbols from the custom set (all character classes)", () => {
    const mask =
      random_uppercase_checked |
      random_lowercase_checked |
      random_numbers_checked |
      random_symbols_checked;
    const [password] = generate("Random", mask, 64, symbols_common_1);
    for (const ch of pickSymbols(password)) {
      expect(symbols_common_1).toContain(ch);
    }
  });

  it("defaults to the full symbol set when omitted", () => {
    const [password] = generate("Random", random_symbols_checked, 64);
    expect(password).toHaveLength(64);
    for (const ch of password) {
      expect(characters_symbols).toContain(ch);
    }
  });

  it("ignores the symbols param for Memorable type", () => {
    const words = generate("Memorable", memorable_full_words_checked, 4, "!@#");
    expect(words).toHaveLength(4);
    for (const word of words) {
      expect(word).toMatch(/^[a-zA-Z]+$/);
    }
  });

  it("presets are normalized subsets of the full set", () => {
    // 预设必须按全集顺序排列,页面用字符串相等判断快捷按钮激活态
    for (const preset of [symbols_common_1, symbols_common_2]) {
      const normalized = characters_symbols
        .split("")
        .filter((ch) => preset.includes(ch))
        .join("");
      expect(preset).toBe(normalized);
    }
  });
});
