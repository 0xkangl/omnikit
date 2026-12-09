import { useId, useState } from "react";
import { useTranslations } from "use-intl";
import { Check, X } from "lucide-react";
import CryptoJS from "crypto-js";
// CryptoJS.SHA3 实为 pre-NIST Keccak，与 FIPS 202 标准 SHA-3 不同，SHA3 系列须用 noble
import {
  sha3_224,
  sha3_256,
  sha3_384,
  sha3_512,
  keccak_224,
  keccak_256,
  keccak_384,
  keccak_512,
} from "@noble/hashes/sha3.js";
import { hmac } from "@noble/hashes/hmac.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

import Layout from "../../components/layout";
import { showToast } from "../../libs/toast";
import { CopyButton } from "../../components/ui/copy-btn";
import { StyledCheckbox } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  WorkbenchFrame,
  ControlDeck,
  PaneFrame,
  SwitchTrack,
  MicroButton,
} from "../../components/workbench";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

interface HashDigestMap {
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
  keccak_224: string;
  keccak_256: string;
  keccak_384: string;
  keccak_512: string;
  RIPEMD160: string;
}

type AlgorithmId =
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
  | "keccak-224"
  | "keccak-256"
  | "keccak-384"
  | "keccak-512"
  | "RIPEMD160";

const HASH_ENTRIES: { id: AlgorithmId; key: keyof HashDigestMap; label: string }[] = [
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
  { id: "keccak-224", key: "keccak_224", label: "Keccak-224" },
  { id: "keccak-256", key: "keccak_256", label: "Keccak-256" },
  { id: "keccak-384", key: "keccak_384", label: "Keccak-384" },
  { id: "keccak-512", key: "keccak_512", label: "Keccak-512" },
  { id: "RIPEMD160", key: "RIPEMD160", label: "RIPEMD-160" },
];

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes.toLocaleString()} B`;
  if (bytes < 1024 * 1024) {
    return `${bytes.toLocaleString()} B · ${(bytes / 1024).toFixed(2)} KiB`;
  }
  return `${bytes.toLocaleString()} B · ${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function TextHashing() {
  const t = useTranslations("hashing");
  const tc = useTranslations("common");
  const contentId = useId();
  const passphraseId = useId();
  const compareId = useId();

  const [mode, setMode] = useState<"hash" | "hmac">("hash");
  const [types, setTypes] = useState<AlgorithmId[]>(["md5", "sha1", "sha256", "sha512"]);
  const [content, setContent] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [isTrim, setIsTrim] = useState(true);
  const [testChecksum, setTestChecksum] = useState("");

  const raw = isTrim ? content.trim() : content;
  const rawBytes = utf8ToBytes(raw);
  const sizeLabel = formatByteSize(rawBytes.length);

  const hashRes: HashDigestMap | undefined = raw
    ? {
        md5: types.includes("md5") ? CryptoJS.MD5(raw).toString() : "",
        sha1: types.includes("sha1") ? CryptoJS.SHA1(raw).toString() : "",
        sha224: types.includes("sha224") ? CryptoJS.SHA224(raw).toString() : "",
        sha256: types.includes("sha256") ? CryptoJS.SHA256(raw).toString() : "",
        sha384: types.includes("sha384") ? CryptoJS.SHA384(raw).toString() : "",
        sha512: types.includes("sha512") ? CryptoJS.SHA512(raw).toString() : "",
        sha3_224: types.includes("sha3-224") ? bytesToHex(sha3_224(rawBytes)) : "",
        sha3_256: types.includes("sha3-256") ? bytesToHex(sha3_256(rawBytes)) : "",
        sha3_384: types.includes("sha3-384") ? bytesToHex(sha3_384(rawBytes)) : "",
        sha3_512: types.includes("sha3-512") ? bytesToHex(sha3_512(rawBytes)) : "",
        keccak_224: types.includes("keccak-224") ? bytesToHex(keccak_224(rawBytes)) : "",
        keccak_256: types.includes("keccak-256") ? bytesToHex(keccak_256(rawBytes)) : "",
        keccak_384: types.includes("keccak-384") ? bytesToHex(keccak_384(rawBytes)) : "",
        keccak_512: types.includes("keccak-512") ? bytesToHex(keccak_512(rawBytes)) : "",
        RIPEMD160: types.includes("RIPEMD160") ? CryptoJS.RIPEMD160(raw).toString() : "",
      }
    : undefined;

  const hmacRes: HashDigestMap | undefined =
    raw && passphrase
      ? (() => {
          const keyBytes = utf8ToBytes(passphrase);
          return {
            md5: types.includes("md5") ? CryptoJS.HmacMD5(raw, passphrase).toString() : "",
            sha1: types.includes("sha1") ? CryptoJS.HmacSHA1(raw, passphrase).toString() : "",
            sha224: types.includes("sha224") ? CryptoJS.HmacSHA224(raw, passphrase).toString() : "",
            sha256: types.includes("sha256") ? CryptoJS.HmacSHA256(raw, passphrase).toString() : "",
            sha384: types.includes("sha384") ? CryptoJS.HmacSHA384(raw, passphrase).toString() : "",
            sha512: types.includes("sha512") ? CryptoJS.HmacSHA512(raw, passphrase).toString() : "",
            sha3_224: types.includes("sha3-224")
              ? bytesToHex(hmac(sha3_224, keyBytes, rawBytes))
              : "",
            sha3_256: types.includes("sha3-256")
              ? bytesToHex(hmac(sha3_256, keyBytes, rawBytes))
              : "",
            sha3_384: types.includes("sha3-384")
              ? bytesToHex(hmac(sha3_384, keyBytes, rawBytes))
              : "",
            sha3_512: types.includes("sha3-512")
              ? bytesToHex(hmac(sha3_512, keyBytes, rawBytes))
              : "",
            keccak_224: types.includes("keccak-224")
              ? bytesToHex(hmac(keccak_224, keyBytes, rawBytes))
              : "",
            keccak_256: types.includes("keccak-256")
              ? bytesToHex(hmac(keccak_256, keyBytes, rawBytes))
              : "",
            keccak_384: types.includes("keccak-384")
              ? bytesToHex(hmac(keccak_384, keyBytes, rawBytes))
              : "",
            keccak_512: types.includes("keccak-512")
              ? bytesToHex(hmac(keccak_512, keyBytes, rawBytes))
              : "",
            RIPEMD160: types.includes("RIPEMD160")
              ? CryptoJS.HmacRIPEMD160(raw, passphrase).toString()
              : "",
          };
        })()
      : undefined;

  const activeResult = mode === "hmac" ? hmacRes : hashRes;
  const normalizedCompare = testChecksum.trim().toLowerCase();
  const visibleRows = activeResult
    ? HASH_ENTRIES.map((entry) => ({
        label: entry.label,
        key: entry.key,
        value: activeResult[entry.key],
      })).filter((row) => Boolean(row.value))
    : [];
  const hasCompareMatch =
    Boolean(normalizedCompare) && visibleRows.some((row) => row.value === normalizedCompare);

  function toggleAlgorithm(id: AlgorithmId) {
    setTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <section id="calculator">
      <WorkbenchFrame>
        <ControlDeck>
          <SwitchTrack
            ariaLabel={tc("hashing")}
            value={mode}
            onChange={setMode}
            options={[
              { value: "hash", label: tc("hashing") },
              { value: "hmac", label: tc("hmac") },
            ]}
          />

          <div className="flex flex-wrap items-center gap-3">
            <StyledCheckbox
              label={tc("trimWhiteSpace")}
              id="isTrimCheck"
              checked={isTrim}
              onChange={(e) => setIsTrim(e.target.checked)}
            />
            <MicroButton
              danger
              disabled={!content && !passphrase}
              onClick={() => {
                setContent("");
                setPassphrase("");
                setTestChecksum("");
                showToast(tc("allCleared"), "danger", 2000);
              }}
            >
              <X size={14} aria-hidden="true" />
              {tc("clearAll")}
            </MicroButton>
          </div>
        </ControlDeck>

        <div
          role="group"
          aria-label="Algorithms"
          className="flex flex-wrap items-center gap-1.5 border-b border-border-grid bg-bg-plate px-3 py-2"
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

        <div className="grid min-w-0 grid-cols-1 gap-px lg:grid-cols-2 [&>*]:min-w-0">
          <div className="grid min-w-0 grid-cols-1 gap-px [&>*]:min-w-0">
            <PaneFrame
              label={tc("plainText")}
              htmlFor={contentId}
              meta={sizeLabel}
              variant="input"
              active={Boolean(content)}
              actions={
                <>
                  <CopyButton getContent={() => (isTrim ? content.trim() : content)} />
                  {content && (
                    <MicroButton
                      danger
                      onClick={() => {
                        setContent("");
                        showToast(tc("cleared"), "danger", 2000);
                      }}
                    >
                      {tc("clear")}
                    </MicroButton>
                  )}
                </>
              }
            >
              <textarea
                id={contentId}
                placeholder="Paste or type the plain text here"
                rows={mode === "hmac" ? 6 : 10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[10rem] w-full flex-1 resize-y bg-transparent px-3 py-2.5 font-mono text-[0.875rem] leading-relaxed text-fg-primary placeholder:text-fg-muted focus:outline-none"
              />
            </PaneFrame>

            {mode === "hmac" && (
              <PaneFrame
                label={tc("secretPassphrase")}
                htmlFor={passphraseId}
                variant="input"
                active={Boolean(passphrase)}
                actions={
                  <>
                    <CopyButton getContent={() => passphrase} />
                    {passphrase && (
                      <MicroButton
                        danger
                        onClick={() => {
                          setPassphrase("");
                          showToast(tc("cleared"), "danger", 2000);
                        }}
                      >
                        {tc("clear")}
                      </MicroButton>
                    )}
                  </>
                }
              >
                <textarea
                  id={passphraseId}
                  placeholder={t("passphrasePlaceholder")}
                  rows={3}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  className="w-full flex-1 resize-y bg-transparent px-3 py-2.5 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted focus:outline-none"
                />
              </PaneFrame>
            )}
          </div>

          <PaneFrame
            label={mode === "hmac" ? tc("hmac") : tc("hashing")}
            meta={activeResult ? `${visibleRows.length} · ${sizeLabel}` : undefined}
            variant="output"
          >
            <div className="flex items-center gap-2 border-b border-border-grid bg-bg-plate px-3 py-2">
              <input
                id={compareId}
                type="text"
                aria-label={t("pasteToCompare")}
                placeholder={t("pasteToCompare")}
                value={testChecksum}
                onChange={(e) => setTestChecksum(e.target.value)}
                className="min-w-0 flex-1 rounded-[3px] border border-border-control bg-bg-readout px-2.5 py-1 font-mono text-[0.8125rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none"
              />
              {normalizedCompare && activeResult && (
                <Badge variant={hasCompareMatch ? "success" : "danger"}>
                  {hasCompareMatch ? "Match" : "No match"}
                </Badge>
              )}
              {testChecksum && (
                <MicroButton
                  danger
                  title={tc("clear")}
                  ariaLabel={tc("clear")}
                  onClick={() => setTestChecksum("")}
                >
                  <X size={14} aria-hidden="true" />
                </MicroButton>
              )}
            </div>

            {activeResult && visibleRows.length > 0 ? (
              <div className="flex-1 overflow-x-auto bg-bg-readout">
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
                    {visibleRows.map((row) => {
                      const isMatch = Boolean(normalizedCompare) && row.value === normalizedCompare;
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
            ) : (
              <div className="flex flex-1 items-center justify-center bg-bg-readout px-4 py-12 text-center text-[0.875rem] text-fg-muted">
                {mode === "hmac" && raw && !passphrase
                  ? t("passphrasePlaceholder")
                  : t("emptyResult")}
              </div>
            )}
          </PaneFrame>
        </div>
      </WorkbenchFrame>
    </section>
  );
}

function HashingExtraSections() {
  const tc = useTranslations("common");
  const t = useTranslations("hashing");
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {tc("algorithms.md5Title")}
        </h2>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {tc("algorithms.md5")}
        </p>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {tc("algorithms.sha1Title")}
        </h2>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {tc("algorithms.sha1")}
        </p>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {tc("algorithms.sha2Title")}
        </h2>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {tc("algorithms.sha2")}
        </p>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {tc("algorithms.sha2extra")}
        </p>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {tc("algorithms.sha3Title")}
        </h2>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {tc("algorithms.sha3")}
        </p>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.hmacTitle")}
        </h2>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {t("descriptions.hmac")}
        </p>
      </div>
    </div>
  );
}

export default function HashingPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <TextHashing />
        <RelatedTools currentTool="hashing" />
        <DescriptionSection namespace="hashing" extraSections={<HashingExtraSections />} />
      </div>
    </Layout>
  );
}
