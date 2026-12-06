// 五态判定的内容比对部分：size 预筛 → SHA-256。
// crypto.subtle.digest 不支持流式，必须整读内存，故设 HASH_MAX_BYTES 上限，
// 超限且 size 相同的文件诚实标注 skipped（未比对），不冒充 identical。
import { HASH_MAX_BYTES, type EntryStatus } from "./types";

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function classifyPair(a: File, b: File): Promise<EntryStatus> {
  if (a.size !== b.size) return "modified";
  if (a.size > HASH_MAX_BYTES) return "skipped";
  if (a.size === 0) return "identical";
  return (await sha256(a)) === (await sha256(b)) ? "identical" : "modified";
}
