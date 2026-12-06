import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { isBinaryFile } from "../../../libs/file/binary-sniff";
import { MAX_FILE_BYTES } from "../../../libs/file/limits";
import { compute, runDiffSync, WORKER_THRESHOLD } from "../../../libs/diff/compute";
import { normalize } from "../../../libs/diff/normalize";
import { looksLikeJson } from "../../../libs/diff/json-tokenizer";
import type { DiffRowData } from "../../../libs/diff/types";
import { DiffViewer, type ViewerState } from "../../diff/components/DiffViewer";

export interface EntryDiffProps {
  a: File;
  b: File;
}

type DrillState =
  | { kind: "loading" }
  | { kind: "tooLarge" }
  | { kind: "binary" }
  | { kind: "error" }
  | { kind: "rows"; rows: DiffRowData[]; hasChanges: boolean; jsonMode: boolean };

export function EntryDiff({ a, b }: EntryDiffProps) {
  const t = useTranslations("folder-diff");
  const [state, setState] = useState<DrillState>({ kind: "loading" });

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    (async () => {
      if (a.size > MAX_FILE_BYTES || b.size > MAX_FILE_BYTES) {
        if (!cancelled) setState({ kind: "tooLarge" });
        return;
      }
      if ((await isBinaryFile(a)) || (await isBinaryFile(b))) {
        if (!cancelled) setState({ kind: "binary" });
        return;
      }
      const n1 = normalize(await a.text());
      const n2 = normalize(await b.text());
      const jsonMode = looksLikeJson(n1) && looksLikeJson(n2);
      const res =
        n1.length + n2.length < WORKER_THRESHOLD
          ? runDiffSync(n1, n2, false, false)
          : await compute(n1, n2, false, false);
      if (!cancelled)
        setState({ kind: "rows", rows: res.rows, hasChanges: res.hasChanges, jsonMode });
    })().catch(() => {
      if (!cancelled) setState({ kind: "error" });
    });
    return () => {
      cancelled = true;
    };
  }, [a, b]);

  if (state.kind === "loading") {
    return (
      <div className="py-4 text-center text-xs text-fg-muted">
        {t("comparing", { done: "…", total: "…" })}
      </div>
    );
  }
  if (state.kind === "tooLarge") {
    return <div className="py-4 text-center text-xs text-fg-muted">{t("drillTooLarge")}</div>;
  }
  if (state.kind === "binary") {
    return <div className="py-4 text-center text-xs text-fg-muted">{t("binaryChanged")}</div>;
  }
  if (state.kind === "error") {
    return <div className="py-4 text-center text-xs text-danger">{t("drillLoadFailed")}</div>;
  }

  // 哈希判定为 modified 但规范化后无行差异（如仅换行符不同）→ DiffViewer 的 equal 态
  const viewerState: ViewerState = state.hasChanges
    ? { kind: "result", rows: state.rows }
    : { kind: "equal" };
  return (
    <div className="py-2">
      <DiffViewer state={viewerState} viewMode="inline" jsonMode={state.jsonMode} />
    </div>
  );
}
