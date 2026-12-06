// Worker 入口：逐对判态（File 可结构化克隆传入），每 50 个上报一次进度
import { classifyPair } from "./hash";
import type { CompareRequest, EntryStatus, FolderEntry } from "./types";

self.onmessage = async (ev: MessageEvent<CompareRequest>) => {
  const { id, pairs } = ev.data;
  try {
    const entries: FolderEntry[] = [];
    for (let i = 0; i < pairs.length; i++) {
      const p = pairs[i];
      let status: EntryStatus;
      if (!p.a) status = "added";
      else if (!p.b) status = "removed";
      else status = await classifyPair(p.a, p.b);
      entries.push({
        path: p.path,
        status,
        aSize: p.a ? p.a.size : null,
        bSize: p.b ? p.b.size : null,
      });
      if ((i + 1) % 50 === 0) {
        self.postMessage({ id, kind: "progress", done: i + 1, total: pairs.length });
      }
    }
    self.postMessage({ id, kind: "done", entries });
  } catch (e) {
    self.postMessage({
      id,
      kind: "error",
      message: e instanceof Error ? e.message : "compare failed",
    });
  }
};
