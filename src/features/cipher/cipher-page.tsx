import { useState } from "react";
import CryptoJS from "crypto-js";
import { ArrowLeft, ArrowRight, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "use-intl";
import DescriptionSection from "../../components/description-section";
import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import {
  StyledCheckbox,
  StyledInput,
  StyledSelect,
} from "../../components/ui/input";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  WorkbenchFrame,
} from "../../components/workbench";
import { showToast } from "../../libs/toast";

type Algorithms = "AES" | "DES" | "Triple DES" | "Rabbit" | "RC4" | "RC4Drop";
type BlockMode = "CBC" | "CFB" | "CTR" | "OFB" | "ECB";
type PaddingScheme =
  | "Pkcs7"
  | "Iso97971"
  | "AnsiX923"
  | "Iso10126"
  | "ZeroPadding"
  | "NoPadding";

function Conversion() {
  const t = useTranslations("cipher");
  const tc = useTranslations("common");
  const [rawContent, setRawContent] = useState<string>("");
  const [isTrimRaw, setIsTrimRaw] = useState<boolean>(true);
  const [passphrase, setPassphrase] = useState<string>("");
  const [legacyPassphraseTrim, setLegacyPassphraseTrim] = useState(false);
  const [encryptedContent, setEncryptedContent] = useState<string>("");

  const [algorithm, setAlgorithm] = useState<Algorithms>("AES");
  const [mode, setMode] = useState<BlockMode>("CBC");
  const [paddingScheme, setPaddingScheme] = useState<PaddingScheme>("Pkcs7");
  const [droppedWords, setDroppedWords] = useState<number>(192);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const decryptionPassphrase = legacyPassphraseTrim
    ? passphrase.trim()
    : passphrase;

  function getRawContent() {
    return isTrimRaw ? rawContent.trim() : rawContent;
  }

  function getMode() {
    switch (mode) {
      case "CBC":
        return CryptoJS.mode.CBC;
      case "CFB":
        return CryptoJS.mode.CFB;
      case "CTR":
        return CryptoJS.mode.CTR;
      case "ECB":
        return CryptoJS.mode.ECB;
      case "OFB":
        return CryptoJS.mode.OFB;
    }
  }

  function getPaddingScheme() {
    switch (paddingScheme) {
      case "AnsiX923":
        return CryptoJS.pad.AnsiX923;
      case "Iso10126":
        return CryptoJS.pad.Iso10126;
      case "Iso97971":
        return CryptoJS.pad.Iso97971;
      case "NoPadding":
        return CryptoJS.pad.NoPadding;
      case "ZeroPadding":
        return CryptoJS.pad.ZeroPadding;
      case "Pkcs7":
        return CryptoJS.pad.Pkcs7;
    }
  }

  function doEncrypt() {
    const raw = getRawContent();
    const phrase = passphrase;
    if (raw && phrase) {
      let encrypted;
      switch (algorithm) {
        case "AES":
          encrypted = CryptoJS.AES.encrypt(raw, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "DES":
          encrypted = CryptoJS.DES.encrypt(raw, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "Triple DES":
          encrypted = CryptoJS.TripleDES.encrypt(raw, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "RC4":
          encrypted = CryptoJS.RC4.encrypt(raw, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "RC4Drop":
          encrypted = CryptoJS.RC4Drop.encrypt(raw, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
            drop: droppedWords,
          });
          break;
        case "Rabbit":
          encrypted = CryptoJS.Rabbit.encrypt(raw, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
      }
      setRawContent(raw);
      setEncryptedContent(encrypted.toString());
      showToast(tc("encrypted"), "success", 3000);
    }
  }

  function doDecrypt() {
    const encrypted = encryptedContent.trim();
    const phrase = decryptionPassphrase;
    if (encrypted && phrase) {
      let decrypted;
      switch (algorithm) {
        case "AES":
          decrypted = CryptoJS.AES.decrypt(encrypted, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "DES":
          decrypted = CryptoJS.DES.decrypt(encrypted, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "Triple DES":
          decrypted = CryptoJS.TripleDES.decrypt(encrypted, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "RC4":
          decrypted = CryptoJS.RC4.decrypt(encrypted, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
        case "RC4Drop":
          decrypted = CryptoJS.RC4Drop.decrypt(encrypted, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
            drop: droppedWords,
          });
          break;
        case "Rabbit":
          decrypted = CryptoJS.Rabbit.decrypt(encrypted, phrase, {
            mode: getMode(),
            padding: getPaddingScheme(),
          });
          break;
      }
      setEncryptedContent(encrypted);
      try {
        setRawContent(decrypted.toString(CryptoJS.enc.Utf8));
        showToast(tc("decrypted"), "success", 3000);
      } catch {
        showToast(tc("alert.invalidCipher"), "danger", 3000);
      }
    }
  }

  return (
    <section id="conversion">
      <WorkbenchFrame>
        <ControlDeck>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={!getRawContent() || !passphrase}
              onClick={doEncrypt}
            >
              {tc("encrypted")}
              <ArrowRight size={14} aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!encryptedContent.trim() || !decryptionPassphrase}
              onClick={doDecrypt}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              {tc("decrypted")}
            </Button>

            <span
              className="hidden h-4 w-px bg-border-grid sm:inline-block"
              aria-hidden="true"
            />

            <label className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-fg-secondary">
              <span>{t("algorithms")}</span>
              <select
                aria-label="Cipher Algorithms"
                value={algorithm}
                onChange={(e) => {
                  const next = e.target.value as Algorithms;
                  setAlgorithm(next);
                  if (next === "RC4Drop") {
                    setDroppedWords(192);
                  }
                }}
                className="min-h-[1.875rem] rounded-[3px] border border-border-control bg-bg-plate px-2.5 py-1 text-[0.8125rem] font-medium text-fg-primary bevel-cap focus:border-signal-accent focus:outline-none"
              >
                <option value="AES">AES</option>
                <option value="DES">DES</option>
                <option value="Triple DES">Triple DES</option>
                <option value="Rabbit">Rabbit</option>
                <option value="RC4">RC4</option>
                <option value="RC4Drop">RC4Drop</option>
              </select>
            </label>

            <Button
              variant="secondary"
              size="sm"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <SlidersHorizontal size={13} aria-hidden="true" />
              {tc("advancedSettings")}
              <ChevronDown
                size={13}
                aria-hidden="true"
                className={`transition-transform duration-100 ${showAdvanced ? "rotate-180" : ""}`}
              />
            </Button>
          </div>

          <Button
            variant="danger"
            size="sm"
            disabled={
              !rawContent &&
              !encryptedContent &&
              !passphrase &&
              !legacyPassphraseTrim
            }
            onClick={() => {
              setRawContent("");
              setEncryptedContent("");
              setPassphrase("");
              setLegacyPassphraseTrim(false);
              showToast(tc("allCleared"), "danger", 2000);
            }}
          >
            <X size={14} aria-hidden="true" />
            {tc("clearAll")}
          </Button>
        </ControlDeck>

        {/* Passphrase strip */}
        <div className="border-b border-border-grid bg-bg-plate px-3 py-2.5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="passphraseTextarea"
              className="text-[0.8125rem] font-semibold text-fg-primary"
            >
              {tc("secretPassphrase")}
            </label>
            <p
              id="cipherPassphraseHelp"
              className="text-[0.8125rem] text-fg-muted"
            >
              {t("passphraseWhitespaceHelp")}
            </p>
          </div>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <textarea
                id="passphraseTextarea"
                aria-describedby="cipherPassphraseHelp"
                placeholder={t("passphrasePlaceholder")}
                rows={2}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                spellCheck={false}
                className="w-full rounded-[3px] border border-border-control bg-bg-readout px-3 py-1.5 font-mono text-[0.875rem] leading-5 text-fg-primary placeholder:text-fg-muted buffer-well focus:border-signal-accent focus:shadow-input-focus focus:outline-none resize-y"
              />
            </div>
            <div className="flex shrink-0 items-center gap-1 pt-0.5">
              <CopyButton getContent={() => passphrase} alwaysShow />
              <MicroButton
                danger
                disabled={!passphrase}
                onClick={() => {
                  setPassphrase("");
                  showToast(tc("cleared"), "danger", 2000);
                }}
              >
                {tc("clear")}
              </MicroButton>
            </div>
          </div>
          <StyledCheckbox
            className="mt-2"
            label={t("legacyPassphraseTrim")}
            checked={legacyPassphraseTrim}
            onChange={(event) => setLegacyPassphraseTrim(event.target.checked)}
          />
        </div>

        {/* Collapsible advanced strip */}
        {showAdvanced && (
          <div className="grid grid-cols-1 gap-3 border-b border-border-grid bg-bg-rail/60 px-3 py-2.5 sm:grid-cols-3">
            <StyledSelect
              label={t("blockMode")}
              aria-label="Block Mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as BlockMode)}
            >
              <option value="CBC">CBC</option>
              <option value="CFB">CFB</option>
              <option value="CTR">CTR</option>
              <option value="OFB">OFB</option>
              <option value="ECB">ECB</option>
            </StyledSelect>

            <StyledSelect
              label={t("paddingScheme")}
              aria-label="Padding Scheme"
              value={paddingScheme}
              onChange={(e) =>
                setPaddingScheme(e.target.value as PaddingScheme)
              }
            >
              <option value="Pkcs7">Pkcs7</option>
              <option value="Iso97971">Iso97971</option>
              <option value="AnsiX923">AnsiX923</option>
              <option value="Iso10126">Iso10126</option>
              <option value="ZeroPadding">ZeroPadding</option>
              <option value="NoPadding">NoPadding</option>
            </StyledSelect>

            {algorithm === "RC4Drop" && (
              <StyledInput
                label={t("droppedWords")}
                type="number"
                id="droppedWords"
                min={1}
                value={droppedWords}
                onChange={(e) => setDroppedWords(parseInt(e.target.value, 10))}
                className="font-mono"
              />
            )}
          </div>
        )}

        {/* Dual Pane: Plaintext <-> Ciphertext */}
        <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
          <PaneFrame
            label={t("plaintext")}
            htmlFor="rawContentTextarea"
            variant="input"
            actions={
              <>
                <StyledCheckbox
                  label={tc("trimWhiteSpace")}
                  id="isTrimCheck"
                  checked={isTrimRaw}
                  onChange={(e) => setIsTrimRaw(e.target.checked)}
                />
                <CopyButton getContent={() => rawContent} alwaysShow />
                <MicroButton
                  danger
                  disabled={!rawContent}
                  onClick={() => {
                    setRawContent("");
                    showToast(tc("cleared"), "danger", 2000);
                  }}
                >
                  {tc("clear")}
                </MicroButton>
              </>
            }
          >
            <textarea
              id="rawContentTextarea"
              placeholder={t("plaintextPlaceholder")}
              rows={9}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              spellCheck={false}
              className="min-h-[16rem] lg:min-h-[22rem] w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin"
            />
          </PaneFrame>

          <PaneFrame
            label={t("ciphertext")}
            htmlFor="encryptedContentTextarea"
            variant="input"
            actions={
              <>
                <CopyButton
                  getContent={() => encryptedContent.trim()}
                  alwaysShow
                />
                <MicroButton
                  danger
                  disabled={!encryptedContent}
                  onClick={() => {
                    setEncryptedContent("");
                    showToast(tc("cleared"), "danger", 2000);
                  }}
                >
                  {tc("clear")}
                </MicroButton>
              </>
            }
          >
            <textarea
              id="encryptedContentTextarea"
              placeholder={t("ciphertextOutput")}
              rows={9}
              value={encryptedContent}
              onChange={(e) => setEncryptedContent(e.target.value)}
              spellCheck={false}
              className="min-h-[16rem] lg:min-h-[22rem] w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin"
            />
          </PaneFrame>
        </div>
      </WorkbenchFrame>
    </section>
  );
}

function CipherExtras() {
  const t = useTranslations("cipher");
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.aesTitle")}
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {t("descriptions.aes")}
        </p>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.desTitle")}
        </h2>
        <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          <p>{t("descriptions.des")}</p>
          <p>{t("descriptions.tripleDes")}</p>
        </div>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.rabbitTitle")}
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {t("descriptions.rabbit")}
        </p>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.rc4Title")}
        </h2>
        <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          <p>{t("descriptions.rc4")}</p>
          <p>{t("descriptions.rc4drop")}</p>
          <p>{t("descriptions.rc4dropConfig")}</p>
        </div>
      </div>
    </div>
  );
}

export default function CipherPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="cipher" />
        <DescriptionSection
          namespace="cipher"
          extraSections={<CipherExtras />}
        />
      </div>
    </Layout>
  );
}
