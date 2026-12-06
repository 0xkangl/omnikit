import { describe, it, expect } from "vitest";
import { classifyPair } from "../hash";
import { HASH_MAX_BYTES } from "../types";

describe("classifyPair", () => {
  it("size 不同直接判 modified（不读内容）", async () => {
    expect(await classifyPair(new File(["ab"], "f"), new File(["abc"], "f"))).toBe("modified");
  });

  it("size 相同内容相同判 identical", async () => {
    expect(await classifyPair(new File(["hello"], "f"), new File(["hello"], "f"))).toBe(
      "identical"
    );
  });

  it("size 相同内容不同判 modified", async () => {
    expect(await classifyPair(new File(["hello"], "f"), new File(["hellx"], "f"))).toBe("modified");
  });

  it("两侧都为空文件判 identical", async () => {
    expect(await classifyPair(new File([], "f"), new File([], "f"))).toBe("identical");
  });

  it("size 相同但超过哈希上限判 skipped（用 size 伪造避免真分配 100MB）", async () => {
    const big = { size: HASH_MAX_BYTES + 1 } as unknown as File;
    const big2 = { size: HASH_MAX_BYTES + 1 } as unknown as File;
    expect(await classifyPair(big, big2)).toBe("skipped");
  });
});
