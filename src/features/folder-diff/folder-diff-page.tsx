import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import DescriptionSection from "../../components/description-section";
import RelatedTools from "../../components/related-tools";
import PrivacyBanner from "../../components/privacy-banner";
import { showToast } from "../../libs/toast";
import { useIsMobile } from "../../hooks/use-is-mobile";
import { pairFiles } from "../../libs/folder-diff/pair";
import { compareFolders } from "../../libs/folder-diff/compare";
import type { FolderEntry, PairedFile, ScanResult } from "../../libs/folder-diff/types";
import { FolderPicker } from "./components/FolderPicker";
import { EntryList } from "./components/EntryList";

function FolderDiffBody() {
  const t = useTranslations("folder-diff");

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
    <>
      {isMobile && <div className="text-xs text-fg-muted mb-2">{t("mobileHint")}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FolderPicker
          label={t("folderA")}
          accent="cyan"
          scan={aScan}
          onScan={setAScan}
          includeIgnored={includeIgnored}
        />
        <FolderPicker
          label={t("folderB")}
          accent="purple"
          scan={bScan}
          onScan={setBScan}
          includeIgnored={includeIgnored}
        />
      </div>
      <label className="mt-3 flex items-center gap-2 text-xs text-fg-secondary cursor-pointer">
        <input
          type="checkbox"
          checked={includeIgnored}
          onChange={(e) => onToggleIgnored(e.target.checked)}
        />
        {t("includeIgnored")}
      </label>

      {progress && (
        <div className="mt-4 flex items-center justify-center h-24 text-fg-muted text-sm">
          {t("comparing", { done: progress.done, total: progress.total })}
        </div>
      )}
      {entries && <EntryList entries={entries} pairsByPath={pairsByPath} />}
    </>
  );
}

export default function FolderDiffPage() {
  const tTools = useTranslations("tools");

  return (
    <Layout categoryLabel={tTools("categories.text")} categorySlug="text-processing">
      <div className="container mx-auto px-4 pt-3 pb-6">
        <PrivacyBanner />
        <FolderDiffBody />
        <DescriptionSection namespace="folder-diff" />
        <RelatedTools currentTool="folder-diff" />
      </div>
    </Layout>
  );
}
