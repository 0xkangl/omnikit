import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { X } from "lucide-react";
import Layout from "../../components/layout";
import DescriptionSection from "../../components/description-section";
import RelatedTools from "../../components/related-tools";
import { StyledCheckbox } from "../../components/ui/input";
import { WorkbenchFrame, ControlDeck, MicroButton } from "../../components/workbench";
import { showToast } from "../../libs/toast";
import { useIsMobile } from "../../hooks/use-is-mobile";
import { pairFiles } from "../../libs/folder-diff/pair";
import { compareFolders } from "../../libs/folder-diff/compare";
import type { FolderEntry, PairedFile, ScanResult } from "../../libs/folder-diff/types";
import { FolderPicker } from "./components/FolderPicker";
import { EntryList } from "./components/EntryList";

function FolderDiffBody() {
  const t = useTranslations("folder-diff");
  const tc = useTranslations("common");

  const [aScan, setAScan] = useState<ScanResult | null>(null);
  const [bScan, setBScan] = useState<ScanResult | null>(null);
  const [includeIgnored, setIncludeIgnored] = useState(false);
  const [entries, setEntries] = useState<FolderEntry[] | null>(null);
  const [pairsByPath, setPairsByPath] = useState<Map<string, PairedFile>>(new Map());
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const isMobile = useIsMobile();

  const latestCallIdRef = useRef(0);

  // 切换忽略开关后已扫结果不再成立，清空强制重选
  function onToggleIgnored(next: boolean) {
    setIncludeIgnored(next);
    if (aScan || bScan) {
      setAScan(null);
      setBScan(null);
      showToast(t("includeIgnoredReset"), "danger", 3000);
    }
  }

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const callId = ++latestCallIdRef.current;
    if (!aScan || !bScan) {
      setEntries(null);
      setPairsByPath(new Map());
      setProgress(null);
      return;
    }
    const pairs = pairFiles(aScan.files, bScan.files);
    setEntries(null);
    setPairsByPath(new Map(pairs.map((p) => [p.path, p])));
    setProgress({ done: 0, total: pairs.length });
    compareFolders(pairs, (done, total) => {
      if (callId === latestCallIdRef.current) setProgress({ done, total });
    })
      .then((res) => {
        if (callId !== latestCallIdRef.current) return;
        setEntries(res);
        setProgress(null);
      })
      .catch(() => {
        if (callId !== latestCallIdRef.current) return;
        showToast(t("compareFailed"), "danger", 3000);
        setProgress(null);
      });
  }, [aScan, bScan, t]);

  return (
    <WorkbenchFrame>
      <ControlDeck>
        <div className="flex flex-wrap items-center gap-3">
          <StyledCheckbox
            label={t("includeIgnored")}
            checked={includeIgnored}
            onChange={(e) => onToggleIgnored(e.target.checked)}
          />
          {isMobile && (
            <span className="text-[0.8125rem] text-fg-muted">{t("mobileHint")}</span>
          )}
        </div>
        {(aScan || bScan) && (
          <MicroButton
            danger
            onClick={() => {
              setAScan(null);
              setBScan(null);
              showToast(tc("allCleared"), "danger", 2000);
            }}
          >
            <X size={14} aria-hidden="true" />
            {tc("clearAll")}
          </MicroButton>
        )}
      </ControlDeck>

      <div className="grid min-w-0 grid-cols-1 gap-px md:grid-cols-2 [&>*]:min-w-0">
        <FolderPicker
          label={t("folderA")}
          scan={aScan}
          onScan={setAScan}
          includeIgnored={includeIgnored}
        />
        <FolderPicker
          label={t("folderB")}
          scan={bScan}
          onScan={setBScan}
          includeIgnored={includeIgnored}
        />
      </div>

      {progress && (
        <div className="flex h-24 items-center justify-center border-t border-border-grid bg-bg-plate font-mono text-[0.875rem] text-fg-muted">
          {t("comparing", { done: progress.done, total: progress.total })}
        </div>
      )}

      {entries && <EntryList entries={entries} pairsByPath={pairsByPath} />}
    </WorkbenchFrame>
  );
}

export default function FolderDiffPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <FolderDiffBody />
        <RelatedTools currentTool="folder-diff" />
        <DescriptionSection namespace="folder-diff" />
      </div>
    </Layout>
  );
}
