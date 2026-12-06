import type {
  MatchResult,
  RegexWorkerRequest,
  RegexWorkerMatchResponse,
  RegexWorkerReplaceResponse,
  RegexWorkerErrorResponse,
} from "./types";

const MAX_MATCHES = 1000;

function mapMatch(match: RegExpMatchArray): MatchResult {
  const value = (match[0] ?? "") as string;
  const index = (match.index ?? 0) as number;
  const groups: Record<string, string> = Object.create(null);

  if (match.groups) {
    for (const [name, val] of Object.entries(match.groups)) {
      groups[name] = val ?? "";
    }
  }

  const groupValues: string[] = [];
  for (let i = 0; i < match.length; i++) {
    groupValues.push(match[i] ?? "");
  }

  return {
    value,
    index,
    endIndex: index + value.length,
    isZeroWidth: value.length === 0,
    groups,
    groupValues,
  };
}

function executeMatch(
  pattern: string,
  flags: string,
  input: string
): Omit<RegexWorkerMatchResponse, "id" | "ok" | "mode"> {
  const regex = new RegExp(pattern, flags);

  if (!regex.global) {
    const match = regex.exec(input);
    return { matches: match ? [mapMatch(match)] : [], matchCount: match ? 1 : 0 };
  }

  const matches: MatchResult[] = [];
  let matchCount = 0;
  for (const match of input.matchAll(regex)) {
    if (matches.length < MAX_MATCHES) matches.push(mapMatch(match));
    matchCount++;
  }
  return { matches, matchCount };
}

function executeReplace(
  pattern: string,
  flags: string,
  input: string,
  replacement: string
): Omit<RegexWorkerReplaceResponse, "id" | "ok" | "mode"> {
  const regex = new RegExp(pattern, flags);
  const output = input.replace(regex, replacement);
  if (!regex.global) {
    regex.lastIndex = 0;
    return { output, replaceCount: regex.test(input) ? 1 : 0 };
  }
  let replaceCount = 0;
  for (const _match of input.matchAll(regex)) replaceCount++;
  return { output, replaceCount };
}

self.onmessage = (ev: MessageEvent<RegexWorkerRequest>) => {
  const req = ev.data;
  try {
    if (req.mode === "match") {
      const { matches, matchCount } = executeMatch(req.pattern, req.flags, req.input);
      const res: RegexWorkerMatchResponse = {
        id: req.id,
        ok: true,
        mode: "match",
        matches,
        matchCount,
      };
      (self as unknown as Worker).postMessage(res);
    } else {
      const { output, replaceCount } = executeReplace(
        req.pattern,
        req.flags,
        req.input,
        req.replacement ?? ""
      );
      const res: RegexWorkerReplaceResponse = {
        id: req.id,
        ok: true,
        mode: "replace",
        output,
        replaceCount,
      };
      (self as unknown as Worker).postMessage(res);
    }
  } catch (e) {
    const err: RegexWorkerErrorResponse = {
      id: req.id,
      ok: false,
      message: e instanceof Error ? e.message : String(e),
    };
    (self as unknown as Worker).postMessage(err);
  }
};
