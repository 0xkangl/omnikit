import type { CompareWorkerMessage, FolderEntry, PairedFile } from "./types";

type Pending = {
  resolve: (entries: FolderEntry[]) => void;
  reject: (err: Error) => void;
  onProgress: (done: number, total: number) => void;
};

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./folder-diff.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (ev: MessageEvent<CompareWorkerMessage>) => {
    const msg = ev.data;
    const entry = pending.get(msg.id);
    if (!entry) return;
    if (msg.kind === "progress") {
      entry.onProgress(msg.done, msg.total);
      return;
    }
    pending.delete(msg.id);
    if (msg.kind === "done") entry.resolve(msg.entries);
    else entry.reject(new Error(msg.message));
  };
  worker.onerror = () => {
    for (const { reject } of pending.values()) reject(new Error("worker error"));
    pending.clear();
  };
  return worker;
}

export function compareFolders(
  pairs: PairedFile[],
  onProgress: (done: number, total: number) => void
): Promise<FolderEntry[]> {
  const w = ensureWorker();
  const id = nextId++;
  return new Promise<FolderEntry[]>((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    w.postMessage({ id, pairs });
  });
}

export function terminateCompareWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
    pending.clear();
  }
}
