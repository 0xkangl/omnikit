import { useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  QrCode,
  Download,
  Clipboard,
  Upload,
  X,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import { Button } from "../../components/ui/button";
import {
  StyledInput,
  StyledTextarea,
  StyledSelect,
  StyledCheckbox,
} from "../../components/ui/input";
import { showToast } from "../../libs/toast";
import { NeonTabs } from "../../components/ui/tabs";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  RangeNumberInput,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import { buildContent } from "../../libs/qrcode/encode";
import { checkCapacity } from "../../libs/qrcode/capacity";
import { DEFAULT_STYLING, SEED_DATA, buildOptions } from "../../libs/qrcode/styling";
import type {
  ContentType,
  QrPayload,
  StylingOptions,
  TextPayload,
  WifiPayload,
  VCardPayload,
  EmailPayload,
  SmsPayload,
  WhatsAppPayload,
  PersistedState,
  PersistedStyling,
  DotStyle,
  ErrorCorrection,
} from "../../libs/qrcode/types";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const CONTENT_TYPES: ContentType[] = ["text", "wifi", "vcard", "email", "sms", "whatsapp"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_MIN_DIGITS = 3;
const ACCEPTED_LOGO_MIME = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const DOT_STYLES: DotStyle[] = ["square", "rounded", "dots", "classy", "classy-rounded"];
const EC_LEVELS: ErrorCorrection[] = ["L", "M", "Q", "H"];
const RESOLUTIONS = [300, 600, 1024] as const;
const SCHEMA_VERSION = 1;

function emptyPayload(type: ContentType): QrPayload {
  switch (type) {
    case "text":
      return { type: "text", content: "" };
    case "wifi":
      return { type: "wifi", ssid: "", password: "", encryption: "WPA", hidden: false };
    case "vcard":
      return {
        type: "vcard",
        firstName: "",
        lastName: "",
        phone: "",
        email: "",
        org: "",
        url: "",
        address: "",
      };
    case "email":
      return { type: "email", to: "", subject: "", body: "" };
    case "sms":
      return { type: "sms", phone: "", message: "" };
    case "whatsapp":
      return { type: "whatsapp", phone: "", message: "" };
  }
}

function canCopyImage(): boolean {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.clipboard?.write &&
    typeof ClipboardItem !== "undefined"
  );
}

async function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function requiredFieldsValid(p: QrPayload): boolean {
  switch (p.type) {
    case "text":
      return p.content.length > 0;
    case "wifi":
      if (p.ssid.length === 0) return false;
      return p.encryption === "nopass" ? true : p.password.length > 0;
    case "vcard":
      return p.firstName.length > 0 || p.lastName.length > 0 || p.org.length > 0;
    case "email":
      return EMAIL_RE.test(p.to);
    case "sms":
      return p.phone.replace(/[^\d]/g, "").length >= PHONE_MIN_DIGITS;
    case "whatsapp":
      return p.phone.replace(/[^\d]/g, "").length >= PHONE_MIN_DIGITS;
  }
}

function loadPersisted(): PersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.qrcode);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (parsed.schemaVersion !== SCHEMA_VERSION) return null;
    return parsed as PersistedState;
  } catch {
    return null;
  }
}

function savePersisted(styling: StylingOptions, lastContentType: ContentType) {
  if (typeof window === "undefined") return;
  try {
    const { logo: _, ...rest } = styling;
    const payload: PersistedState = {
      styling: rest as PersistedStyling,
      lastContentType,
      schemaVersion: SCHEMA_VERSION,
    };
    localStorage.setItem(STORAGE_KEYS.qrcode, JSON.stringify(payload));
  } catch {
    /* quota exceeded */
  }
}

function TextForm({
  payload,
  onChange,
  capacityStatus = "ok",
}: {
  payload: TextPayload;
  onChange: (p: TextPayload) => void;
  capacityStatus?: "ok" | "near" | "over";
}) {
  const t = useTranslations("qrcode");
  const borderClass =
    capacityStatus === "over"
      ? "border-danger focus:border-danger"
      : capacityStatus === "near"
        ? "border-warning focus:border-warning"
        : "";
  return (
    <StyledTextarea
      label={t("fields.content")}
      placeholder={t("fields.contentPlaceholder")}
      rows={5}
      value={payload.content}
      onChange={(e) => onChange({ ...payload, content: e.target.value })}
      className={`font-mono ${borderClass}`}
    />
  );
}

function WifiForm({
  payload,
  onChange,
}: {
  payload: WifiPayload;
  onChange: (p: WifiPayload) => void;
}) {
  const t = useTranslations("qrcode");
  const [showPwd, setShowPwd] = useState(false);
  const passwordDisabled = payload.encryption === "nopass";
  return (
    <div className="flex flex-col gap-3">
      <StyledInput
        label={t("fields.ssid")}
        value={payload.ssid}
        onChange={(e) => onChange({ ...payload, ssid: e.target.value })}
      />
      <StyledSelect
        label={t("fields.encryption")}
        value={payload.encryption}
        onChange={(e) => {
          const v = e.target.value as WifiPayload["encryption"];
          onChange({
            ...payload,
            encryption: v,
            password: v === "nopass" ? "" : payload.password,
          });
        }}
      >
        <option value="WPA">WPA / WPA2</option>
        <option value="WEP">WEP</option>
        <option value="nopass">{t("fields.encryption")}: None</option>
      </StyledSelect>
      <div className="relative">
        <StyledInput
          label={t("fields.password")}
          type={showPwd ? "text" : "password"}
          disabled={passwordDisabled}
          value={passwordDisabled ? "" : payload.password}
          onChange={(e) => onChange({ ...payload, password: e.target.value })}
          className="pr-10"
        />
        {!passwordDisabled && (
          <button
            type="button"
            className="absolute right-2.5 top-[31px] rounded-[2px] p-1 text-fg-muted hover:text-fg-primary transition-[color] duration-100 cursor-pointer"
            onClick={() => setShowPwd((v) => !v)}
            aria-label={showPwd ? t("styling.hidePassword") : t("styling.showPassword")}
          >
            {showPwd ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          </button>
        )}
      </div>
      <StyledCheckbox
        label={t("fields.hidden")}
        checked={payload.hidden}
        onChange={(e) => onChange({ ...payload, hidden: e.target.checked })}
      />
    </div>
  );
}

function VCardForm({
  payload,
  onChange,
}: {
  payload: VCardPayload;
  onChange: (p: VCardPayload) => void;
}) {
  const t = useTranslations("qrcode");
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <StyledInput
        label={t("fields.firstName")}
        value={payload.firstName}
        onChange={(e) => onChange({ ...payload, firstName: e.target.value })}
      />
      <StyledInput
        label={t("fields.lastName")}
        value={payload.lastName}
        onChange={(e) => onChange({ ...payload, lastName: e.target.value })}
      />
      <StyledInput
        label={t("fields.phone")}
        value={payload.phone}
        onChange={(e) => onChange({ ...payload, phone: e.target.value })}
      />
      <StyledInput
        label={t("fields.email")}
        value={payload.email}
        onChange={(e) => onChange({ ...payload, email: e.target.value })}
      />
      <StyledInput
        label={t("fields.org")}
        value={payload.org}
        onChange={(e) => onChange({ ...payload, org: e.target.value })}
      />
      <StyledInput
        label={t("fields.url")}
        value={payload.url}
        onChange={(e) => onChange({ ...payload, url: e.target.value })}
      />
      <div className="sm:col-span-2">
        <StyledInput
          label={t("fields.address")}
          value={payload.address}
          onChange={(e) => onChange({ ...payload, address: e.target.value })}
        />
      </div>
    </div>
  );
}

function EmailForm({
  payload,
  onChange,
}: {
  payload: EmailPayload;
  onChange: (p: EmailPayload) => void;
}) {
  const t = useTranslations("qrcode");
  const invalid = payload.to.length > 0 && !EMAIL_RE.test(payload.to);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <StyledInput
          label={t("fields.to")}
          value={payload.to}
          onChange={(e) => onChange({ ...payload, to: e.target.value })}
          className={invalid ? "border-danger focus:border-danger" : ""}
        />
        {invalid && (
          <span className="mt-1 block text-[0.8125rem] text-danger">
            {t("errors.invalidEmail")}
          </span>
        )}
      </div>
      <StyledInput
        label={t("fields.subject")}
        value={payload.subject}
        onChange={(e) => onChange({ ...payload, subject: e.target.value })}
      />
      <StyledTextarea
        label={t("fields.body")}
        rows={4}
        value={payload.body}
        onChange={(e) => onChange({ ...payload, body: e.target.value })}
      />
    </div>
  );
}

function SmsForm({
  payload,
  onChange,
}: {
  payload: SmsPayload;
  onChange: (p: SmsPayload) => void;
}) {
  const t = useTranslations("qrcode");
  return (
    <div className="flex flex-col gap-3">
      <StyledInput
        label={t("fields.phone")}
        value={payload.phone}
        onChange={(e) => onChange({ ...payload, phone: e.target.value })}
      />
      <StyledTextarea
        label={t("fields.message")}
        rows={4}
        value={payload.message}
        onChange={(e) => onChange({ ...payload, message: e.target.value })}
      />
    </div>
  );
}

function WhatsAppForm({
  payload,
  onChange,
}: {
  payload: WhatsAppPayload;
  onChange: (p: WhatsAppPayload) => void;
}) {
  const t = useTranslations("qrcode");
  return (
    <div className="flex flex-col gap-3">
      <StyledInput
        label={t("fields.phone")}
        value={payload.phone}
        onChange={(e) => onChange({ ...payload, phone: e.target.value })}
      />
      <StyledTextarea
        label={t("fields.message")}
        rows={4}
        value={payload.message}
        onChange={(e) => onChange({ ...payload, message: e.target.value })}
      />
    </div>
  );
}

function LogoControls({
  styling,
  onChange,
}: {
  styling: StylingOptions;
  onChange: (s: StylingOptions) => void;
}) {
  const t = useTranslations("qrcode");
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handleFile(file: File) {
    if (!ACCEPTED_LOGO_MIME.includes(file.type)) {
      showToast(t("errors.logoNotImage"), "danger", 3000);
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      showToast(t("errors.logoTooLarge"), "danger", 3000);
      return;
    }
    const dataUrl = await readAsDataUrl(file);
    const next: StylingOptions = {
      ...styling,
      logo: {
        dataUrl,
        size: styling.logo?.size ?? 0.4,
        margin: styling.logo?.margin ?? 4,
        hideBackgroundDots: styling.logo?.hideBackgroundDots ?? true,
      },
    };
    if (next.errorCorrection === "L" || next.errorCorrection === "M") {
      next.errorCorrection = "H";
      showToast(t("errors.ecBumpedForLogo"), "info", 3000);
    }
    onChange(next);
  }

  function clearLogo() {
    const { logo: _, ...rest } = styling;
    onChange(rest);
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[0.8125rem] font-medium text-fg-secondary">{t("styling.logo")}</span>
      {!styling.logo ? (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- file drop zone with click fallback
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-[3px] border border-dashed border-border-control bg-bg-readout p-4 text-center text-[0.875rem] text-fg-muted hover:border-signal-accent hover:text-fg-primary transition-[border-color,color] duration-100"
        >
          <Upload size={18} aria-hidden="true" />
          <span>{t("styling.logoUpload")}</span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-2">
            <img
              src={styling.logo.dataUrl}
              alt="logo preview"
              className="h-10 w-10 rounded-[2px] border border-border-grid bg-white object-contain"
            />
            <MicroButton onClick={clearLogo} danger>
              <X size={14} aria-hidden="true" />
              <span>{t("styling.logoRemove")}</span>
            </MicroButton>
          </div>

          <RangeNumberInput
            label={t("styling.logoSize")}
            min={0.2}
            max={0.5}
            step={0.05}
            value={styling.logo.size}
            onChange={(v) =>
              onChange({
                ...styling,
                logo: { ...styling.logo!, size: v },
              })
            }
          />

          <StyledCheckbox
            label={t("styling.logoHideDots")}
            checked={styling.logo.hideBackgroundDots}
            onChange={(e) =>
              onChange({
                ...styling,
                logo: { ...styling.logo!, hideBackgroundDots: e.target.checked },
              })
            }
          />
        </div>
      )}
    </div>
  );
}

function StyleConfig({
  styling,
  onChange,
}: {
  styling: StylingOptions;
  onChange: (s: StylingOptions) => void;
}) {
  const t = useTranslations("qrcode");
  const [open, setOpen] = useState(true);

  function handleReset() {
    const persisted = loadPersisted();
    if (persisted) {
      savePersisted(DEFAULT_STYLING, persisted.lastContentType);
    } else {
      localStorage.removeItem(STORAGE_KEYS.qrcode);
    }
    onChange(DEFAULT_STYLING);
  }

  return (
    <PaneFrame
      label={t("styling.title")}
      variant="output"
      actions={
        <>
          <MicroButton onClick={handleReset} title={t("styling.reset")} danger>
            <RotateCcw size={13} aria-hidden="true" />
            <span>{t("styling.resetLabel")}</span>
          </MicroButton>
          <MicroButton
            onClick={() => setOpen((v) => !v)}
            ariaLabel={t("styling.title")}
          >
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            />
          </MicroButton>
        </>
      }
    >
      {open && (
        <div className="p-4">
          <NeonTabs
            tabs={[
              {
                label: t("styling.tabAppearance"),
                content: (
                  <div className="flex flex-col gap-4 pt-1">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-3 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-2">
                        <label
                          htmlFor="qr-fg-color"
                          className="text-[0.875rem] font-medium text-fg-secondary"
                        >
                          {t("styling.foreground")}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[0.8125rem] text-fg-muted">
                            {styling.foregroundColor}
                          </span>
                          <input
                            id="qr-fg-color"
                            type="color"
                            value={styling.foregroundColor}
                            onChange={(e) =>
                              onChange({ ...styling, foregroundColor: e.target.value })
                            }
                            className="h-7 w-10 cursor-pointer rounded-[2px] border border-border-control bg-bg-plate"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-[3px] border border-border-grid bg-bg-readout px-3 py-2">
                        <label
                          htmlFor="qr-bg-color"
                          className="text-[0.875rem] font-medium text-fg-secondary"
                        >
                          {t("styling.background")}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[0.8125rem] text-fg-muted">
                            {styling.backgroundColor}
                          </span>
                          <input
                            id="qr-bg-color"
                            type="color"
                            value={styling.backgroundColor}
                            onChange={(e) =>
                              onChange({ ...styling, backgroundColor: e.target.value })
                            }
                            className="h-7 w-10 cursor-pointer rounded-[2px] border border-border-control bg-bg-plate"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[0.8125rem] font-medium text-fg-secondary">
                        {t("styling.dotStyle")}
                      </span>
                      <SwitchTrack<DotStyle>
                        role="group"
                        ariaLabel={t("styling.dotStyle")}
                        value={styling.dotStyle}
                        onChange={(d) => onChange({ ...styling, dotStyle: d })}
                        options={DOT_STYLES.map((d) => ({
                          value: d,
                          label: t(`styling.dotStyle_${d}`),
                        }))}
                      />
                    </div>
                  </div>
                ),
              },
              {
                label: t("styling.tabSize"),
                content: (
                  <div className="flex flex-col gap-4 pt-1">
                    <div className="space-y-1.5">
                      <span className="block text-[0.8125rem] font-medium text-fg-secondary">
                        {t("styling.resolution")}
                      </span>
                      <SwitchTrack<number>
                        role="group"
                        ariaLabel={t("styling.resolution")}
                        value={styling.size}
                        onChange={(r) => onChange({ ...styling, size: r })}
                        options={RESOLUTIONS.map((r) => ({
                          value: r,
                          label: t(`styling.resolution${r}`),
                        }))}
                      />
                    </div>

                    <RangeNumberInput
                      label={t("styling.margin")}
                      min={0}
                      max={40}
                      step={2}
                      unit="px"
                      value={styling.margin}
                      onChange={(v) => onChange({ ...styling, margin: v })}
                    />
                  </div>
                ),
              },
              {
                label: t("styling.tabAdvanced"),
                content: (
                  <div className="flex flex-col gap-4 pt-1">
                    <div className="space-y-1.5">
                      <span className="block text-[0.8125rem] font-medium text-fg-secondary">
                        {t("styling.errorCorrection")}
                      </span>
                      <SwitchTrack<ErrorCorrection>
                        role="group"
                        ariaLabel={t("styling.errorCorrection")}
                        value={styling.logo ? "H" : styling.errorCorrection}
                        onChange={(ec) => onChange({ ...styling, errorCorrection: ec })}
                        options={EC_LEVELS.map((ec) => ({
                          value: ec,
                          label: ec,
                          disabled: !!styling.logo && ec !== "H",
                        }))}
                      />
                    </div>
                    <LogoControls styling={styling} onChange={onChange} />
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}
    </PaneFrame>
  );
}

type QrInstance = {
  append: (el: HTMLElement) => void;
  update: (opts: ReturnType<typeof buildOptions>) => void;
  download: (opts: { name: string; extension: "svg" | "png" }) => Promise<void>;
  getRawData: (ext: "png") => Promise<Blob | null>;
};

export default function QrCodePage() {
  const t = useTranslations("qrcode");
  const tc = useTranslations("common");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const qrRef = useRef<QrInstance | null>(null);
  const updateRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overWarnedRef = useRef(false);
  const nearWarnedRef = useRef(false);
  const saveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [qrReady, setQrReady] = useState(false);
  const [applied, setApplied] = useState<{ data: string; styling: StylingOptions } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [clipboardSupported, setClipboardSupported] = useState(false);
  const [contentType, setContentType] = useState<ContentType>("text");
  const [payload, setPayload] = useState<QrPayload>(emptyPayload("text"));
  const [styling, setStyling] = useState<StylingOptions>(DEFAULT_STYLING);
  const [userHasInteracted, setUserHasInteracted] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- mount-only hydration from localStorage; safe pattern for SSR */
    const persisted = loadPersisted();
    if (persisted) {
      setStyling(persisted.styling);
      setContentType(persisted.lastContentType);
      setPayload(emptyPayload(persisted.lastContentType));
    }
    setClipboardSupported(canCopyImage());
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (saveRef.current) clearTimeout(saveRef.current);
    saveRef.current = setTimeout(() => savePersisted(styling, contentType), 500);
    return () => {
      if (saveRef.current) clearTimeout(saveRef.current);
    };
  }, [styling, contentType, hydrated]);

  const requiredOk = requiredFieldsValid(payload);
  const userContent = userHasInteracted && requiredOk ? buildContent(payload) : "";
  const data = userContent || SEED_DATA;
  const capacity = checkCapacity(data, styling.errorCorrection);
  const overCapacity = capacity.status === "over";
  const nearCapacity = capacity.status === "near";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mod = await import("qr-code-styling");
        const QRCodeStyling = mod.default;
        if (cancelled || !containerRef.current) return;
        const qr = new QRCodeStyling(
          buildOptions(SEED_DATA, DEFAULT_STYLING),
        ) as unknown as QrInstance;
        qr.append(containerRef.current);
        qrRef.current = qr;
        setQrReady(true);
      } catch {
        showToast(t("errors.libraryLoadFailed"), "danger", 5000);
      }
    })();
    return () => {
      cancelled = true;
      qrRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!qrReady || !qrRef.current) return;
    if (overCapacity) {
      if (!overWarnedRef.current) {
        overWarnedRef.current = true;
        showToast(t("errors.contentTooLong"), "danger", 5000);
      }
      return;
    }
    overWarnedRef.current = false;
    if (updateRef.current) clearTimeout(updateRef.current);
    updateRef.current = setTimeout(() => {
      try {
        qrRef.current?.update(buildOptions(data, styling));
        setApplied({ data, styling });
      } catch {
        showToast(t("errors.generateFailed"), "danger", 3000);
      }
    }, 150);
    return () => {
      if (updateRef.current) clearTimeout(updateRef.current);
    };
  }, [data, styling, overCapacity, qrReady, t]);

  useEffect(() => {
    if (nearCapacity && !nearWarnedRef.current) {
      nearWarnedRef.current = true;
      showToast(t("errors.contentNearLimit"), "warning", 3000);
    }
    if (!nearCapacity && !overCapacity) nearWarnedRef.current = false;
  }, [nearCapacity, overCapacity, t]);

  const invalidPreview = overCapacity || (userHasInteracted && !requiredOk);
  const exportDisabled =
    invalidPreview || !qrReady || applied?.data !== data || applied.styling !== styling;

  async function download(extension: "svg" | "png") {
    try {
      await qrRef.current?.download({ name: "qrcode", extension });
    } catch {
      showToast(t("errors.generateFailed"), "danger", 3000);
    }
  }

  async function copyPng() {
    try {
      const blob = await qrRef.current?.getRawData("png");
      if (!blob) throw new Error("PNG unavailable");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showToast(t("export.copied"), "success", 1500);
    } catch {
      showToast(tc("copyFailed"), "danger", 1500);
    }
  }

  const handlePayloadChange = (p: QrPayload) => {
    setUserHasInteracted(true);
    setPayload(p);
  };

  const activeEc = styling.logo ? "H" : styling.errorCorrection;

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <WorkbenchFrame>
          {/* Top Control Deck */}
          <ControlDeck>
            <SwitchTrack<ContentType>
              role="group"
              value={contentType}
              onChange={(tp) => {
                setContentType(tp);
                setPayload(emptyPayload(tp));
                setUserHasInteracted(false);
              }}
              options={CONTENT_TYPES.map((tp) => ({
                value: tp,
                label: t(`contentTypes.${tp}`),
              }))}
            />
            <span className="font-mono text-[0.8125rem] text-fg-muted tabular-nums">
              {styling.size}×{styling.size} · EC {activeEc}
            </span>
          </ControlDeck>

          {/* 2-Column Flush Workbench */}
          <div className="grid grid-cols-1 gap-px bg-border-grid md:grid-cols-[minmax(0,1fr)_minmax(19rem,24rem)]">
            {/* Left Column: Inputs + Style Options */}
            <div className="flex min-w-0 flex-col gap-px bg-border-grid">
              <PaneFrame label={t(`contentTypes.${contentType}`)} variant="output">
                <div className="p-4">
                  {contentType === "text" && (
                    <TextForm
                      payload={payload as TextPayload}
                      onChange={handlePayloadChange}
                      capacityStatus={capacity.status}
                    />
                  )}
                  {contentType === "wifi" && (
                    <WifiForm payload={payload as WifiPayload} onChange={handlePayloadChange} />
                  )}
                  {contentType === "vcard" && (
                    <VCardForm payload={payload as VCardPayload} onChange={handlePayloadChange} />
                  )}
                  {contentType === "email" && (
                    <EmailForm payload={payload as EmailPayload} onChange={handlePayloadChange} />
                  )}
                  {contentType === "sms" && (
                    <SmsForm payload={payload as SmsPayload} onChange={handlePayloadChange} />
                  )}
                  {contentType === "whatsapp" && (
                    <WhatsAppForm
                      payload={payload as WhatsAppPayload}
                      onChange={handlePayloadChange}
                    />
                  )}
                </div>
              </PaneFrame>

              <StyleConfig styling={styling} onChange={setStyling} />
            </div>

            {/* Right Column: Sticky Optical Preview Readout */}
            <div className="bg-bg-plate">
              <div className="md:sticky md:top-16">
                <PaneFrame
                  label="QR"
                  meta={`${styling.size}px`}
                  variant="output"
                >
                  <div className="flex flex-col items-center gap-4 p-4">
                    <div className="flex aspect-square w-full max-w-[300px] items-center justify-center overflow-hidden rounded-[3px] border border-border-control bg-white p-4">
                      <div
                        ref={containerRef}
                        className={`flex h-full w-full items-center justify-center [&_canvas]:max-h-full [&_canvas]:max-w-full [&_canvas]:object-contain ${
                          invalidPreview ? "hidden" : ""
                        }`}
                      />
                      {invalidPreview && (
                        <div className="flex flex-col items-center gap-2 px-4 text-center text-[0.875rem] text-neutral-600">
                          <QrCode size={44} className="opacity-40" aria-hidden="true" />
                          <span>
                            {overCapacity ? t("errors.contentTooLong") : t("preview.empty")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`grid w-full max-w-[300px] gap-2 ${
                        clipboardSupported ? "grid-cols-3" : "grid-cols-2"
                      }`}
                    >
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => download("png")}
                        disabled={exportDisabled}
                      >
                        <Download size={14} aria-hidden="true" />
                        {t("export.png")}
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => download("svg")}
                        disabled={exportDisabled}
                      >
                        <Download size={14} aria-hidden="true" />
                        {t("export.svg")}
                      </Button>
                      {clipboardSupported && (
                        <Button
                          variant="secondary"
                          size="md"
                          onClick={copyPng}
                          disabled={exportDisabled}
                        >
                          <Clipboard size={14} aria-hidden="true" />
                          {t("export.clipboard")}
                        </Button>
                      )}
                    </div>
                  </div>
                </PaneFrame>
              </div>
            </div>
          </div>
        </WorkbenchFrame>

        <DescriptionSection namespace="qrcode" />
        <RelatedTools currentTool="qrcode" />
      </div>
    </Layout>
  );
}
