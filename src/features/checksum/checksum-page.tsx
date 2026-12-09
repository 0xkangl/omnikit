import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { fromEvent } from "file-selector";
import { Check, Play, Plus, X } from "lucide-react";
import CryptoJS from "crypto-js";
// CryptoJS.algo.SHA3 实为 pre-NIST Keccak，与 FIPS 202 标准 SHA-3 不同，SHA3 系列须用 noble
import { sha3_224, sha3_256, sha3_384, sha3_512 } from "@noble/hashes/sha3.js";
import { bytesToHex } from "@noble/hashes/utils.js";

import Layout from "../../components/layout";
import { showToast } from "../../libs/toast";
import { CopyButton } from "../../components/ui/copy-btn";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Accordion } from "../../components/ui/accordion";
import {
  WorkbenchFrame,
  ControlDeck,
  PaneFrame,
  MicroButton,
} from "../../components/workbench";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

interface HashResult {
  title: string;
  size: string;

  md5: string;
  sha1: string;

  sha224: string;
  sha256: string;
  sha384: string;
  sha512: string;

  sha3_224: string;
  sha3_256: string;
  sha3_384: string;
  sha3_512: string;

  RIPEMD160: string;
}

type ChecksumAlgoId =
  | "md5"
  | "sha1"
  | "sha224"
  | "sha256"
  | "sha384"
  | "sha512"
  | "sha3-224"
  | "sha3-256"
  | "sha3-384"
  | "sha3-512"
  | "RIPEMD160";

const HASH_ENTRIES: {
  id: ChecksumAlgoId;
  key: keyof Omit<HashResult, "title" | "size">;
  label: string;
}[] = [
  { id: "md5", key: "md5", label: "MD5" },
  { id: "sha1", key: "sha1", label: "SHA-1" },
  { id: "sha224", key: "sha224", label: "SHA-224" },
  { id: "sha256", key: "sha256", label: "SHA-256" },
  { id: "sha384", key: "sha384", label: "SHA-384" },
  { id: "sha512", key: "sha512", label: "SHA-512" },
  { id: "sha3-224", key: "sha3_224", label: "SHA3-224" },
  { id: "sha3-256", key: "sha3_256", label: "SHA3-256" },
  { id: "sha3-384", key: "sha3_384", label: "SHA3-384" },
  { id: "sha3-512", key: "sha3_512", label: "SHA3-512" },
  { id: "RIPEMD160", key: "RIPEMD160", label: "RIPEMD-160" },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes.toLocaleString()} B`;
  if (bytes < 1024 * 1024) {
    return `${bytes.toLocaleString()} B · ${(bytes / 1024).toFixed(2)} KiB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${bytes.toLocaleString()} B · ${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  }
  return `${bytes.toLocaleString()} B · ${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GiB`;
}

// 统一 CryptoJS 与 noble 两种流式哈希器的接口
interface StreamHasher {
  update(bytes: Uint8Array): void;
  finalizeHex(): string;
}

function wrapCryptoJs(hasher: ReturnType<typeof CryptoJS.algo.MD5.create>): StreamHasher {
  return {
    update: (bytes) => hasher.update(CryptoJS.lib.WordArray.create(bytes)),
    finalizeHex: () => hasher.finalize().toString(),
  };
}

function wrapNoble(hasher: ReturnType<typeof sha3_256.create>): StreamHasher {
  return {
    update: (bytes) => hasher.update(bytes),
    finalizeHex: () => bytesToHex(hasher.digest()),
  };
}

function createHasher(type: string): StreamHasher | null {
  switch (type) {
    case "md5":
      return wrapCryptoJs(CryptoJS.algo.MD5.create());
    case "sha1":
      return wrapCryptoJs(CryptoJS.algo.SHA1.create());
    case "sha224":
      return wrapCryptoJs(CryptoJS.algo.SHA224.create());
    case "sha256":
      return wrapCryptoJs(CryptoJS.algo.SHA256.create());
    case "sha384":
      return wrapCryptoJs(CryptoJS.algo.SHA384.create());
    case "sha512":
      return wrapCryptoJs(CryptoJS.algo.SHA512.create());
    case "sha3-224":
      return wrapNoble(sha3_224.create());
    case "sha3-256":
      return wrapNoble(sha3_256.create());
    case "sha3-384":
      return wrapNoble(sha3_384.create());
    case "sha3-512":
      return wrapNoble(sha3_512.create());
    case "RIPEMD160":
      return wrapCryptoJs(CryptoJS.algo.RIPEMD160.create());
    default:
      return null;
  }
}

async function computeFileHashes(
  file: File,
  activeTypes: ChecksumAlgoId[],
  signal?: AbortSignal
): Promise<HashResult> {
  const hashers = new Map<string, ReturnType<typeof createHasher>>();
  for (const type of activeTypes) {
    const hasher = createHasher(type);
    if (hasher) hashers.set(type, hasher);
  }

  const reader = file.stream().getReader();
  let processedBytes = 0;
  const YIELD_INTERVAL = 1024 * 1024;
  let nextYieldAt = YIELD_INTERVAL;

  try {
    while (true) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const { done, value } = await reader.read();
      if (done) break;
      for (const h of hashers.values()) {
        h?.update(value);
      }
      processedBytes += value.byteLength;
      if (processedBytes >= nextYieldAt) {
        nextYieldAt += YIELD_INTERVAL;
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
  } finally {
    reader.releaseLock();
  }

  const sizeFormatted = formatFileSize(file.size);
  const result: HashResult = {
    title: file.name,
    size: file.type ? `${file.type} · ${sizeFormatted}` : sizeFormatted,
    md5: "",
    sha1: "",
    sha224: "",
    sha256: "",
    sha384: "",
    sha512: "",
    sha3_224: "",
    sha3_256: "",
    sha3_384: "",
    sha3_512: "",
    RIPEMD160: "",
  };

  for (const [type, hasher] of hashers) {
    if (!hasher) continue;
    const key = type.replace("-", "_") as keyof Omit<HashResult, "title" | "size">;
    (result as unknown as Record<string, string>)[key] = hasher.finalizeHex();
  }

  return result;
}

function ChecksumTable({
  data,
  compareChecksum,
}: {
  data: HashResult;
  compareChecksum: string;
}) {
  const tc = useTranslations("common");
  const rows = HASH_ENTRIES.map((entry) => ({
    key: entry.key,
    label: entry.label,
    value: data[entry.key],
  })).filter((row) => Boolean(row.value));

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border-grid bg-bg-plate">
            <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted whitespace-nowrap">
              Algorithm
            </th>
            <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
              Digest
            </th>
            <th className="w-12 px-3 py-2 text-right text-[0.8125rem] font-medium text-fg-muted">
              {tc("copy")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-grid">
          <tr className="bg-bg-plate/60">
            <th
              scope="row"
              className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted whitespace-nowrap"
            >
              {tc("size")}
            </th>
            <td colSpan={2} className="px-3 py-2 font-mono text-[0.8125rem] text-fg-secondary">
              {data.size}
            </td>
          </tr>
          {rows.map((row) => {
            const isMatch = Boolean(compareChecksum) && row.value === compareChecksum;
            return (
              <tr
                key={row.key}
                className={`transition-colors duration-100 ${
                  isMatch ? "bg-bg-plate" : "hover:bg-bg-plate/60"
                }`}
              >
                <th
                  scope="row"
                  className={`px-3 py-2.5 font-mono text-[0.8125rem] font-medium whitespace-nowrap ${
                    isMatch ? "text-success" : "text-fg-secondary"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {isMatch && <Check size={14} className="text-success" aria-hidden="true" />}
                    {row.label}
                  </span>
                </th>
                <td
                  className={`px-3 py-2.5 font-mono text-[0.875rem] break-all ${
                    isMatch ? "font-semibold text-success" : "text-fg-primary"
                  }`}
                >
                  {row.value}
                </td>
                <td className="px-3 py-2 text-right">
                  <CopyButton getContent={() => row.value} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FileCalculator() {
  const t = useTranslations("checksum");
  const tc = useTranslations("common");
  const compareId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [hashResList, setHashResList] = useState<HashResult[]>([]);
  const [types, setTypes] = useState<ChecksumAlgoId[]>(["md5", "sha256"]);
  const [compareInput, setCompareInput] = useState("");
  const [calculating, setCalculating] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!calculating) return;
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 200);
    return () => clearInterval(timer);
  }, [calculating]);

  function formatElapsed(seconds: number): string {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  }

  function toggleAlgorithm(id: ChecksumAlgoId) {
    setTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const abortRef = useRef<AbortController | null>(null);

  function cancelCalculation() {
    abortRef.current?.abort();
    abortRef.current = null;
    setCalculating(false);
    setElapsed(0);
    setHashResList([]);
  }

  async function handleCalculate() {
    if (selectedFiles.length === 0 || calculating) return;
    setCalculating(true);
    setElapsed(0);
    setHashResList([]);
    const abortController = new AbortController();
    abortRef.current = abortController;

    const results: HashResult[] = [];
    for (const file of selectedFiles) {
      if (abortController.signal.aborted) break;
      try {
        const result = await computeFileHashes(file, types, abortController.signal);
        if (abortController.signal.aborted) break;
        results.push(result);
      } catch (e) {
        if (!abortController.signal.aborted) {
          showToast(`${file.name}: ${e instanceof Error ? e.message : String(e)}`, "danger", 4000);
        }
        break;
      }
    }
    if (abortController.signal.aborted) return;
    abortRef.current = null;
    setCalculating(false);
    setHashResList(results);
  }

  useEffect(() => {
    const dropZone = dropZoneRef.current;
    if (!dropZone) return;

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const onDrop = async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const files = await fromEvent(e);
      if (files && files.length > 0) {
        setSelectedFiles(files as File[]);
      }
    };

    dropZone.addEventListener("dragover", onDragOver);
    dropZone.addEventListener("drop", onDrop);
    return () => {
      abortRef.current?.abort();
      dropZone.removeEventListener("dragover", onDragOver);
      dropZone.removeEventListener("drop", onDrop);
    };
  }, []);

  const normalizedCompare = compareInput.trim().toLowerCase();

  return (
    <section id="calculator">
      <WorkbenchFrame>
        <ControlDeck>
          <div
            role="group"
            aria-label="Algorithms"
            className="flex flex-wrap items-center gap-1.5"
          >
            {HASH_ENTRIES.map((entry) => {
              const active = types.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleAlgorithm(entry.id)}
                  className={`min-h-[1.75rem] rounded-[2px] border px-2 py-0.5 font-mono text-[0.8125rem] font-medium transition-[background-color,border-color,color] duration-100 cursor-pointer ${
                    active
                      ? "border-signal-accent bg-bg-readout text-fg-primary bevel-cap"
                      : "border-border-grid bg-bg-chassis text-fg-muted hover:border-border-control hover:text-fg-primary"
                  }`}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={selectedFiles.length === 0 || calculating || types.length === 0}
              onClick={handleCalculate}
            >
              <Play size={14} aria-hidden="true" />
              {t("calculate")}
            </Button>
            <MicroButton
              danger
              disabled={selectedFiles.length === 0 || calculating}
              onClick={() => {
                setSelectedFiles([]);
                setHashResList([]);
                setCalculating(false);
                if (fileRef.current) {
                  fileRef.current.value = "";
                }
                showToast(tc("deselected"), "danger", 2000);
              }}
            >
              <X size={14} aria-hidden="true" />
              {selectedFiles.length > 0
                ? t("deselect", { count: selectedFiles.length })
                : tc("clearAll")}
            </MicroButton>
          </div>
        </ControlDeck>

        <div className="flex items-center gap-2 border-b border-border-grid bg-bg-plate px-3 py-2">
          <input
            id={compareId}
            type="text"
            aria-label={tc("compareToChecksum")}
            placeholder={tc("compareToChecksum")}
            value={compareInput}
            onChange={(e) => setCompareInput(e.target.value)}
            className="min-w-0 flex-1 rounded-[3px] border border-border-control bg-bg-readout px-2.5 py-1 font-mono text-[0.8125rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none"
          />
          {compareInput && (
            <MicroButton
              danger
              title={tc("clear")}
              ariaLabel={tc("clear")}
              onClick={() => setCompareInput("")}
            >
              <X size={14} aria-hidden="true" />
            </MicroButton>
          )}
        </div>

        <div className="relative grid min-w-0 grid-cols-1 gap-px lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
          {calculating && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-bg-chassis/85">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-signal-accent border-t-transparent" />
              <span className="font-mono text-[0.875rem] text-fg-primary">
                {tc("calculating")} · {formatElapsed(elapsed)}
              </span>
              <Button variant="danger" size="sm" onClick={cancelCalculation}>
                <X size={14} aria-hidden="true" />
                {tc("cancel")}
              </Button>
            </div>
          )}

          <PaneFrame
            label={t("dropFilesHere")}
            meta={
              selectedFiles.length > 0
                ? `${selectedFiles.length} ${selectedFiles.length > 1 ? "files" : "file"}`
                : t("noFileChosen")
            }
            variant="input"
            active={selectedFiles.length > 0}
            footer={<p className="text-[0.8125rem] text-fg-muted">{t("algoTip")}</p>}
          >
            <div className="flex flex-1 flex-col gap-3 p-3">
              <div
                ref={dropZoneRef}
                className="relative flex min-h-[8.5rem] items-center justify-center rounded-[3px] border border-dashed border-border-control bg-bg-plate px-4 text-center transition-colors duration-100 hover:border-signal-accent"
              >
                <div className="pointer-events-none flex items-center gap-2 text-[0.875rem] font-medium text-fg-secondary">
                  <Plus size={16} className="shrink-0 text-signal-accent" aria-hidden="true" />
                  <span>{t("dropFilesHere")}</span>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  id="fileSelector"
                  aria-label={t("dropFilesHere")}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  onClick={() => {
                    if (fileRef.current) {
                      fileRef.current.value = "";
                    }
                  }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      const files: File[] = [];
                      for (let i = 0; i < e.target.files.length; i++) {
                        files.push(e.target.files.item(i)!);
                      }
                      setSelectedFiles(files);
                      showToast(
                        t("selectedFiles", {
                          count: files.length,
                          files: files.length > 1 ? " files" : " file",
                        }),
                        "info",
                        3000
                      );
                    } else {
                      setSelectedFiles([]);
                    }
                  }}
                  multiple
                />
              </div>

              {selectedFiles.length > 0 && (
                <ul className="divide-y divide-border-grid rounded-[3px] border border-border-grid bg-bg-plate">
                  {selectedFiles.map((file, index) => (
                    <li
                      key={`${file.name}-${file.size}-${index}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-[0.8125rem]"
                    >
                      <span className="min-w-0 truncate font-mono text-fg-primary">
                        {file.name}
                      </span>
                      <span className="shrink-0 font-mono text-fg-muted">
                        {formatFileSize(file.size)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </PaneFrame>

          <PaneFrame
            label={t("checksumOutput")}
            meta={hashResList.length > 0 ? `${hashResList.length}` : undefined}
            variant="output"
          >
            {hashResList.length === 0 ? (
              <div className="flex flex-1 items-center justify-center bg-bg-readout px-4 py-12 text-center text-[0.875rem] text-fg-muted">
                {t("checksumOutput")}
              </div>
            ) : (
              <div className="flex-1 bg-bg-readout p-3">
                <Accordion
                  items={hashResList.map((data, index) => {
                    const matched =
                      Boolean(normalizedCompare) &&
                      HASH_ENTRIES.some((entry) => data[entry.key] === normalizedCompare);
                    return {
                      title: (
                        <span className="flex flex-wrap items-center gap-2 font-mono text-[0.875rem]">
                          <span className="break-all text-fg-primary">{data.title}</span>
                          {normalizedCompare && (
                            <Badge variant={matched ? "success" : "danger"}>
                              {matched ? "Match" : "No match"}
                            </Badge>
                          )}
                        </span>
                      ),
                      content: <ChecksumTable data={data} compareChecksum={normalizedCompare} />,
                      defaultOpen: index === 0,
                    };
                  })}
                />
              </div>
            )}
          </PaneFrame>
        </div>
      </WorkbenchFrame>
    </section>
  );
}

export default function ChecksumPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <FileCalculator />
        <RelatedTools currentTool="checksum" />
        <DescriptionSection namespace="checksum" />
      </div>
    </Layout>
  );
}
