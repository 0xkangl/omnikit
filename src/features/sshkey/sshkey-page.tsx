import { useState, useRef } from "react";
import { Download, Eye, EyeOff, FolderOpen, RefreshCw, Upload, X } from "lucide-react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import { NeonTabs } from "../../components/ui/tabs";
import { StyledInput } from "../../components/ui/input";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import { showToast } from "../../libs/toast";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import { generateKeyPair, parsePublicKey } from "../../libs/sshkey/main";
import type { SshKeyResult, PublicKeyInfo } from "../../libs/sshkey/main";
import { useDropZone } from "../../hooks/useDropZone";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

type KeyType = "rsa" | "ed25519";

function downloadFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function maskPrivateKey(pem: string): string {
  const lines = pem.split("\n");
  return lines
    .map((line) => {
      if (line.startsWith("-----")) return line;
      return "•".repeat(Math.min(line.length, 48));
    })
    .join("\n");
}

function GeneratePanel() {
  const t = useTranslations("sshkey");
  const tc = useTranslations("common");

  const [keyType, setKeyType] = useState<KeyType>("ed25519");
  const [rsaBits, setRsaBits] = useState<number>(4096);
  const [comment, setComment] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showPrivate, setShowPrivate] = useState(true);
  const generation = useRef(0);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<SshKeyResult | null>(null);
  const [deployTarget] = useState(() => {
    if (typeof window === "undefined") return "user@host";
    try {
      return localStorage.getItem(STORAGE_KEYS.sshkeyDeployTarget) || "user@host";
    } catch {
      return "user@host";
    }
  });

  const privFilename = result?.publicKey.startsWith("ssh-rsa ") ? "id_rsa" : "id_ed25519";
  const pubFilename = `${privFilename}.pub`;

  function handleClear() {
    generation.current++;
    setGenerating(false);
    setResult(null);
    setComment("");
    setPassphrase("");
  }

  async function handleGenerate() {
    const request = ++generation.current;
    setGenerating(true);
    try {
      const r = await generateKeyPair({
        type: keyType,
        rsaBits: rsaBits as 2048 | 3072 | 4096,
        comment: comment || undefined,
        passphrase: passphrase || undefined,
      });
      if (request === generation.current) {
        setResult(r);
        setShowPrivate(true);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Generation failed";
      if (request === generation.current) showToast(message, "danger");
    } finally {
      if (request === generation.current) setGenerating(false);
    }
  }

  const deployCmd = result ? `ssh-copy-id -i ${pubFilename} ${deployTarget}` : "";

  return (
    <WorkbenchFrame>
      {/* Top Control Deck */}
      <ControlDeck>
        <div className="flex flex-wrap items-center gap-2.5">
          <SwitchTrack<KeyType>
            role="group"
            ariaLabel={t("inspectKeyType")}
            value={keyType}
            onChange={setKeyType}
            options={[
              { value: "ed25519", label: "Ed25519" },
              { value: "rsa", label: "RSA" },
            ]}
          />

          {keyType === "rsa" && (
            <div className="flex items-center gap-2">
              <span className="text-[0.8125rem] font-medium text-fg-secondary">
                {t("rsaBits")}
              </span>
              <SwitchTrack<number>
                role="group"
                ariaLabel={t("rsaBits")}
                value={rsaBits}
                onChange={setRsaBits}
                options={[
                  { value: 2048, label: "2048" },
                  { value: 3072, label: "3072" },
                  { value: 4096, label: "4096" },
                ]}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleGenerate} disabled={generating}>
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={generating ? "motion-safe:animate-spin" : ""}
            />
            {generating ? t("generating") : t("generate")}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleClear}
            disabled={!generating && !result && !comment && !passphrase}
          >
            <X size={14} aria-hidden="true" />
            {tc("clear")}
          </Button>
        </div>
      </ControlDeck>

      {/* Comment & Passphrase Parameters */}
      <div className="grid grid-cols-1 gap-3 border-b border-border-grid bg-bg-plate p-4 sm:grid-cols-2">
        <StyledInput
          label={t("comment")}
          aria-label={t("comment")}
          placeholder={t("commentPlaceholder")}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="font-mono"
          spellCheck={false}
          autoComplete="off"
        />

        <div>
          <label
            htmlFor="ssh-passphrase-input"
            className="mb-1 block text-[0.8125rem] font-medium text-fg-secondary"
          >
            {t("passphrase")}
          </label>
          <div className="relative">
            <input
              id="ssh-passphrase-input"
              aria-label={t("passphrase")}
              type={showPass ? "text" : "password"}
              placeholder={t("passphrasePlaceholder")}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              className="w-full rounded-[3px] border border-border-control bg-bg-readout px-3 py-1.5 pr-9 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none"
              spellCheck={false}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              aria-label={showPass ? t("hidePassphrase") : t("showPassphrase")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[2px] p-1 text-fg-muted hover:text-fg-primary transition-[color] duration-100 cursor-pointer"
            >
              {showPass ? (
                <EyeOff size={15} aria-hidden="true" />
              ) : (
                <Eye size={15} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Generated Key Pair Output */}
      {result && (
        <>
          <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
            <PaneFrame
              label={t("publicKey")}
              meta={pubFilename}
              variant="input"
              actions={
                <>
                  <CopyButton getContent={() => result.publicKey} label={tc("copy")} size="sm" />
                  <MicroButton
                    onClick={() => downloadFile(result.publicKey + "\n", pubFilename)}
                    ariaLabel={t("downloadPublic")}
                    title={t("downloadPublic")}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>{tc("download")}</span>
                  </MicroButton>
                </>
              }
            >
              <textarea
                value={result.publicKey}
                readOnly
                aria-label={t("publicKey")}
                spellCheck={false}
                className="min-h-[14rem] w-full flex-1 resize-none bg-bg-readout p-3.5 font-mono text-[0.8125rem] leading-relaxed text-fg-primary focus:outline-none"
              />
            </PaneFrame>

            <PaneFrame
              label={t("privateKey")}
              meta={privFilename}
              variant="input"
              actions={
                <>
                  <MicroButton
                    onClick={() => setShowPrivate((prev) => !prev)}
                    active={!showPrivate}
                    ariaLabel={t("privateKey")}
                    title={t("privateKey")}
                  >
                    {showPrivate ? (
                      <EyeOff size={14} aria-hidden="true" />
                    ) : (
                      <Eye size={14} aria-hidden="true" />
                    )}
                  </MicroButton>
                  <CopyButton getContent={() => result.privateKey} label={tc("copy")} size="sm" />
                  <MicroButton
                    onClick={() => downloadFile(result.privateKey + "\n", privFilename)}
                    ariaLabel={t("downloadPrivate")}
                    title={t("downloadPrivate")}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>{tc("download")}</span>
                  </MicroButton>
                </>
              }
            >
              <textarea
                value={showPrivate ? result.privateKey : maskPrivateKey(result.privateKey)}
                readOnly
                aria-label={t("privateKey")}
                spellCheck={false}
                className="min-h-[14rem] w-full flex-1 resize-none bg-bg-readout p-3.5 font-mono text-[0.8125rem] leading-relaxed text-fg-primary focus:outline-none"
              />
            </PaneFrame>
          </div>

          <div className="grid grid-cols-1 gap-px border-t border-border-grid bg-border-grid lg:grid-cols-2">
            <PaneFrame label={t("fingerprint")} variant="output">
              <div className="space-y-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-1.5">
                    <code className="min-w-0 flex-1 break-all font-mono text-[0.8125rem] text-fg-primary">
                      {result.fingerprintSha256}
                    </code>
                    <CopyButton getContent={() => result.fingerprintSha256} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-1.5">
                    <code className="min-w-0 flex-1 break-all font-mono text-[0.8125rem] text-fg-secondary">
                      {result.fingerprintMd5}
                    </code>
                    <CopyButton getContent={() => result.fingerprintMd5} />
                  </div>
                </div>

                <div className="border-t border-border-grid pt-3">
                  <p className="mb-1.5 text-[0.8125rem] font-medium text-fg-secondary">
                    {t("quickDeploy")}
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-2 font-mono text-[0.875rem]">
                    <div className="min-w-0 flex-1 break-all">
                      <span className="select-none text-signal-accent">$</span>{" "}
                      <span className="text-fg-secondary">ssh-copy-id</span>{" "}
                      <span className="text-info">-i</span>{" "}
                      <span className="text-signal-accent">{pubFilename}</span>{" "}
                      <span className="text-fg-primary">{deployTarget}</span>
                    </div>
                    <CopyButton getContent={() => deployCmd} />
                  </div>
                </div>
              </div>
            </PaneFrame>

            <PaneFrame label={t("randomart")} variant="output">
              <pre className="flex-1 overflow-x-auto bg-bg-readout p-4 font-mono text-[0.8125rem] leading-tight text-fg-secondary buffer-well">
                {result.randomart}
              </pre>
            </PaneFrame>
          </div>
        </>
      )}
    </WorkbenchFrame>
  );
}

function InspectPanel() {
  const t = useTranslations("sshkey");
  const tc = useTranslations("common");
  const [input, setInput] = useState("");
  const [info, setInfo] = useState<PublicKeyInfo | null>(null);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dropZone = useDropZone(async (file) => {
    const content = await file.text();
    handleInput(content);
    showToast(tc("fileLoaded"), "success", 2000);
  });

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((content) => {
      handleInput(content);
      showToast(tc("fileLoaded"), "success", 2000);
    });
    e.target.value = "";
  }

  function handleClear() {
    setInput("");
    setInfo(null);
    setError("");
  }

  async function handleInput(val: string) {
    setInput(val);
    if (!val.trim()) {
      setInfo(null);
      setError("");
      return;
    }
    const parsed = await parsePublicKey(val);
    if ("error" in parsed) {
      setError(parsed.error);
      setInfo(null);
    } else {
      setError("");
      setInfo(parsed);
    }
  }

  return (
    <WorkbenchFrame>
      <PaneFrame
        label={t("tabInspect")}
        variant="input"
        actions={
          <>
            <MicroButton onClick={() => fileInputRef.current?.click()}>
              <FolderOpen size={14} aria-hidden="true" />
              <span>{tc("loadFile")}</span>
            </MicroButton>
            <MicroButton onClick={handleClear} disabled={!input} danger>
              <X size={14} aria-hidden="true" />
              <span>{tc("clear")}</span>
            </MicroButton>
          </>
        }
      >
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- drag-and-drop zone */}
        <div
          className="relative"
          onDragOver={dropZone.onDragOver}
          onDragEnter={dropZone.onDragEnter}
          onDragLeave={dropZone.onDragLeave}
          onDrop={dropZone.onDrop}
        >
          {dropZone.isDragging && (
            <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center border-2 border-dashed border-signal-accent bg-bg-plate/95">
              <div className="text-center">
                <Upload size={32} className="mx-auto mb-2 text-signal-accent" aria-hidden="true" />
                <p className="text-[0.9375rem] font-semibold text-fg-primary">{tc("dropActive")}</p>
              </div>
            </div>
          )}
          <textarea
            value={input}
            onChange={(e) => handleInput(e.target.value)}
            aria-label={t("tabInspect")}
            placeholder={t("inspectPlaceholder")}
            className="min-h-[11rem] w-full resize-none bg-bg-readout p-4 font-mono text-[0.875rem] leading-relaxed text-fg-primary placeholder:text-fg-muted focus:outline-none"
            spellCheck={false}
          />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pub,.txt,.pem,.ssh"
          className="hidden"
          onChange={handleFileUpload}
        />
      </PaneFrame>

      {error && (
        <div className="border-t border-border-grid bg-bg-plate px-4 py-2.5 text-[0.875rem] text-danger">
          {error}
        </div>
      )}

      {info && (
        <>
          <div className="grid grid-cols-1 gap-px border-t border-border-grid bg-border-grid sm:grid-cols-3">
            <div className="bg-bg-plate px-4 py-3">
              <div className="text-[0.8125rem] text-fg-muted">{t("inspectKeyType")}</div>
              <div className="mt-0.5 font-mono text-[0.9375rem] font-semibold text-fg-primary">
                {info.type}
              </div>
            </div>
            <div className="bg-bg-plate px-4 py-3">
              <div className="text-[0.8125rem] text-fg-muted">{t("inspectBits")}</div>
              <div className="mt-0.5 font-mono text-[0.9375rem] font-semibold text-fg-primary tabular-nums">
                {info.bits} bits
              </div>
            </div>
            <div className="bg-bg-plate px-4 py-3">
              <div className="text-[0.8125rem] text-fg-muted">{t("inspectComment")}</div>
              <div className="mt-0.5 truncate font-mono text-[0.9375rem] font-semibold text-fg-primary">
                {info.comment || "—"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-px border-t border-border-grid bg-border-grid lg:grid-cols-2">
            <PaneFrame label={t("fingerprint")} variant="output">
              <div className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-1.5">
                  <code className="min-w-0 flex-1 break-all font-mono text-[0.8125rem] text-fg-primary">
                    {info.fingerprintSha256}
                  </code>
                  <CopyButton getContent={() => info.fingerprintSha256} />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-1.5">
                  <code className="min-w-0 flex-1 break-all font-mono text-[0.8125rem] text-fg-secondary">
                    {info.fingerprintMd5}
                  </code>
                  <CopyButton getContent={() => info.fingerprintMd5} />
                </div>
              </div>
            </PaneFrame>

            <PaneFrame label={t("randomart")} variant="output">
              <pre className="flex-1 overflow-x-auto bg-bg-readout p-4 font-mono text-[0.8125rem] leading-tight text-fg-secondary buffer-well">
                {info.randomart}
              </pre>
            </PaneFrame>
          </div>
        </>
      )}
    </WorkbenchFrame>
  );
}

export default function SshKeyPage() {
  const t = useTranslations("sshkey");
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <NeonTabs
          tabs={[
            { label: t("tabGenerate"), content: <GeneratePanel /> },
            { label: t("tabInspect"), content: <InspectPanel /> },
          ]}
        />
        <DescriptionSection namespace="sshkey" howToStepCount={4} faqCount={4} />
        <RelatedTools currentTool="sshkey" />
      </div>
    </Layout>
  );
}
