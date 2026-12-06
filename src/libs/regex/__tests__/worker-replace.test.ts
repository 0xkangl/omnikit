import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { RegexWorkerRequest } from "../types";

const worker = {
  onmessage: undefined as ((event: { data: RegexWorkerRequest }) => void) | undefined,
  postMessage: vi.fn(),
};

beforeAll(async () => {
  vi.stubGlobal("self", worker);
  await import("../match.worker");
});

afterAll(() => vi.unstubAllGlobals());

it.each([
  { flags: "g", input: "a b", replacement: "$<letter>$$", output: "a$ b$", count: 2 },
  { flags: "", input: "ab", replacement: "$$-$1-$2", output: "$-a-$2b", count: 1 },
])("uses JavaScript replacement semantics with flags '$flags'", (example) => {
  const { flags, input, replacement, output, count } = example;
  worker.onmessage!({
    data: { id: 7, mode: "replace", pattern: "(?<letter>[a-z])", flags, input, replacement },
  });
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    id: 7,
    ok: true,
    mode: "replace",
    output,
    replaceCount: count,
  });
});
