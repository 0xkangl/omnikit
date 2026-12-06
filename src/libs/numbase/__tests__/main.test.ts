import { describe, it, expect } from "vitest";
import {
  parseInput,
  formatValue,
  toTwosComplement,
  fromTwosComplement,
  getBits,
  bitsToValue,
} from "../main";

describe("parseInput", () => {
  it("解析含字母的十六进制输入", () => {
    expect(parseInput("ff", 16, 8)).toEqual({ value: 255n });
    expect(parseInput("FF", 16, 8)).toEqual({ value: 255n });
    expect(parseInput("dead", 16, 16)).toEqual({ value: 0xdeadn });
  });

  it("解析二进制与八进制输入", () => {
    expect(parseInput("1010", 2, 8)).toEqual({ value: 10n });
    expect(parseInput("777", 8, 16)).toEqual({ value: 511n });
  });

  it("解析十进制输入（含负数补码）", () => {
    expect(parseInput("65", 10, 8)).toEqual({ value: 65n });
    expect(parseInput("-1", 10, 8)).toEqual({ value: 255n });
    expect(parseInput("-128", 10, 8)).toEqual({ value: 128n });
  });

  it("拒绝非法字符", () => {
    expect(parseInput("2", 2, 8).error).toBe("invalid_digit");
    expect(parseInput("8", 8, 8).error).toBe("invalid_digit");
    expect(parseInput("g", 16, 8).error).toBe("invalid_digit");
    expect(parseInput("-1", 16, 8).error).toBe("invalid_digit");
    expect(parseInput("", 10, 8).error).toBe("empty");
  });

  it("超出位宽时按掩码截断", () => {
    expect(parseInput("100", 16, 8)).toEqual({ value: 0n });
    expect(parseInput("1ff", 16, 8)).toEqual({ value: 255n });
  });
});

describe("formatValue", () => {
  it("十进制按有符号显示", () => {
    expect(formatValue(255n, 10, 8)).toBe("-1");
    expect(formatValue(65n, 10, 8)).toBe("65");
  });

  it("十六进制/二进制按位宽补零", () => {
    expect(formatValue(255n, 16, 8)).toBe("FF");
    expect(formatValue(10n, 16, 16)).toBe("000A");
    expect(formatValue(5n, 2, 8)).toBe("0000 0101");
  });
});

describe("两补数转换", () => {
  it("round-trip 一致", () => {
    for (const v of [-128n, -1n, 0n, 1n, 127n]) {
      expect(fromTwosComplement(toTwosComplement(v, 8), 8)).toBe(v);
    }
  });
});

describe("位编辑", () => {
  it("getBits 与 bitsToValue 互逆", () => {
    const bits = getBits(0b10100101n, 8);
    expect(bits).toEqual([1, 0, 1, 0, 0, 1, 0, 1]);
    expect(bitsToValue(bits, 8)).toBe(0b10100101n);
  });
});
