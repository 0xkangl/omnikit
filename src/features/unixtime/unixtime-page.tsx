import { useEffect, useSyncExternalStore, useState } from "react";
import { useTranslations, useLocale } from "use-intl";
import { ChevronDown, Clock, Eraser, Globe, Pause, Play, RotateCcw, Zap } from "lucide-react";
import Layout from "../../components/layout";
import { CopyButton } from "../../components/ui/copy-btn";
import { StyledInput, StyledSelect } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import {
  parseTimestamp,
  formatRelative,
  formatTimezoneOffset,
  formatIsoInTz,
  formatRfcInTz,
  localIsoWeekNumber,
  buildDate,
  presetParts,
  type UnitMode,
  type Tz,
  type Preset,
} from "../../libs/unixtime/main";
import { showToast } from "../../libs/toast";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const emptySubscribe = () => () => {};

function useCurrentTimestampSeconds(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => Math.trunc(Date.now() / 1000).toString(),
    () => "",
  );
}

let _partsCache: { date: string; time: string; ms: number } | null = null;
let _partsKey = "";

function useNowParts(): { date: string; time: string; ms: number } | null {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      const p = presetParts("now", "local");
      const key = `${p.date}|${p.time}`;
      if (key !== _partsKey) {
        _partsKey = key;
        _partsCache = { date: p.date, time: p.time, ms: 0 };
      }
      return _partsCache;
    },
    () => null,
  );
}

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

function LiveClockStrip() {
  const t = useTranslations("unixtime");
  const [now, setNow] = useState<Date | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    /* eslint-disable react-hooks/set-state-in-effect -- sync client clock immediately on mount/resume */
    setNow(new Date());
    /* eslint-enable react-hooks/set-state-in-effect */
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [paused]);

  const timestampSec = now ? Math.trunc(now.getTime() / 1000).toString() : "";
  const timestampMs = now ? now.getTime().toString() : "";
  const tzName = now ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  const tzOffset = now ? formatTimezoneOffset(now.getTimezoneOffset()) : "";
  const localStr = now
    ? `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`
    : "";

  return (
    <div suppressHydrationWarning>
      <ControlDeck>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="text-[0.875rem] font-semibold text-fg-primary">
            {t("liveClock.title")}
          </span>
          {now && (
            <span className="font-mono text-[0.8125rem] text-fg-muted">
              {t("liveClock.localLabel")} · {tzName} ({tzOffset})
            </span>
          )}
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setPaused((p) => !p);
            showToast(paused ? t("toast.resumed") : t("toast.paused"), "info", 1500);
          }}
          aria-pressed={paused}
          aria-label={paused ? t("liveClock.resume") : t("liveClock.pause")}
        >
          {paused ? (
            <Play size={14} aria-hidden="true" />
          ) : (
            <Pause size={14} aria-hidden="true" />
          )}
          <span>{paused ? t("liveClock.resume") : t("liveClock.pause")}</span>
        </Button>
      </ControlDeck>

      <div className="grid grid-cols-1 gap-px border-b border-border-grid bg-border-grid md:grid-cols-3">
        <div className="flex items-center justify-between gap-3 bg-bg-readout px-4 py-3.5 buffer-well">
          <div className="min-w-0">
            <div className="text-[0.8125rem] text-fg-muted">{t("dateToTs.rows.seconds")}</div>
            <div
              className="mt-0.5 font-mono text-[1.5rem] font-semibold leading-tight text-fg-primary tabular-nums"
              aria-live="off"
            >
              {timestampSec || "\u00A0"}
            </div>
          </div>
          {timestampSec && <CopyButton getContent={() => timestampSec} />}
        </div>

        <div className="flex items-center justify-between gap-3 bg-bg-readout px-4 py-3.5 buffer-well">
          <div className="min-w-0">
            <div className="text-[0.8125rem] text-fg-muted">
              {t("dateToTs.rows.milliseconds")}
            </div>
            <div
              className="mt-0.5 font-mono text-[1.25rem] font-medium leading-tight text-fg-primary tabular-nums"
              aria-live="off"
            >
              {timestampMs || "\u00A0"}
            </div>
          </div>
          {timestampMs && <CopyButton getContent={() => timestampMs} />}
        </div>

        <div className="flex items-center justify-between gap-3 bg-bg-readout px-4 py-3.5 buffer-well">
          <div className="min-w-0">
            <div className="text-[0.8125rem] text-fg-muted">{t("liveClock.localLabel")}</div>
            <div
              className="mt-0.5 truncate font-mono text-[1.125rem] font-medium leading-tight text-fg-primary tabular-nums"
              aria-live="off"
            >
              {localStr || "\u00A0"}
            </div>
          </div>
          {localStr && <CopyButton getContent={() => localStr} />}
        </div>
      </div>
    </div>
  );
}

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Moscow",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Bangkok",
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Australia/Sydney",
  "Pacific/Auckland",
] as const;

const ROW_KEYS = ["iso", "rfc"] as const;

function RelativeTime({ date, locale }: { date: Date; locale: string }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const text = formatRelative(date, now, locale);

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 break-all">{text || "\u00A0"}</span>
      {text && <CopyButton getContent={() => formatRelative(date, new Date(), locale)} />}
    </div>
  );
}

function TimestampToDate() {
  const t = useTranslations("unixtime");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [raw, setRaw] = useState<string | null>(null);
  const [mode, setMode] = useState<UnitMode>("auto");
  const [tz, setTz] = useState<string>("UTC");

  const defaultTs = useCurrentTimestampSeconds();
  const currentRaw = raw ?? defaultTs;

  const parsed = parseTimestamp(currentRaw, mode);
  const date = parsed.ms !== undefined ? new Date(parsed.ms) : null;

  const localStr = date ? date.toLocaleString(locale, { hour12: false }) : "";
  const tzTimeStr = date ? date.toLocaleString(locale, { hour12: false, timeZone: tz }) : "";
  const dayWeek = date
    ? `${new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date)}, ${t("tsToDate.weekShort")}${localIsoWeekNumber(date)}`
    : "";

  const rows: Record<(typeof ROW_KEYS)[number], string> = date
    ? {
        iso: formatIsoInTz(date, tz),
        rfc: formatRfcInTz(date, tz),
      }
    : { iso: "", rfc: "" };

  return (
    <PaneFrame
      label={t("tsToDate.title")}
      variant="output"
      actions={
        <>
          <MicroButton
            onClick={() => {
              const ts = Math.trunc(Date.now() / 1000);
              setRaw(ts.toString());
              if (mode === "milliseconds") setMode("auto");
              showToast(t("toast.applied"), "success", 1500);
            }}
          >
            <Zap size={13} aria-hidden="true" />
            <span>{t("tsToDate.now")}</span>
          </MicroButton>
          <MicroButton
            onClick={() => {
              const d = new Date();
              d.setHours(0, 0, 0, 0);
              setRaw(Math.trunc(d.getTime() / 1000).toString());
              if (mode === "milliseconds") setMode("auto");
              showToast(t("toast.applied"), "success", 1500);
            }}
          >
            <Clock size={13} aria-hidden="true" />
            <span>{t("tsToDate.todayLocal")}</span>
          </MicroButton>
          <MicroButton
            onClick={() => {
              const now = new Date();
              const utcMidnight = Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate(),
              );
              setRaw(Math.trunc(utcMidnight / 1000).toString());
              if (mode === "milliseconds") setMode("auto");
              showToast(t("toast.applied"), "success", 1500);
            }}
          >
            <Globe size={13} aria-hidden="true" />
            <span>{t("tsToDate.todayUtc")}</span>
          </MicroButton>
        </>
      }
    >
      <div className="flex flex-col flex-1" suppressHydrationWarning>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.8125rem] font-medium text-fg-secondary">
              {t("tsToDate.unitLegend")}
            </span>
            <SwitchTrack<UnitMode>
              role="group"
              ariaLabel={t("tsToDate.unitLegend")}
              value={mode}
              onChange={setMode}
              options={[
                { value: "auto", label: t("tsToDate.unitAuto") },
                { value: "seconds", label: t("tsToDate.unitSeconds") },
                { value: "milliseconds", label: t("tsToDate.unitMilliseconds") },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <StyledInput
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label={t("tsToDate.inputLabel")}
                placeholder={t("tsToDate.inputPlaceholder")}
                value={currentRaw}
                onChange={(e) => setRaw(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
            <MicroButton
              onClick={() => {
                setRaw("");
                showToast(tc("cleared"), "info", 1500);
              }}
              disabled={!currentRaw}
              danger
              ariaLabel={t("tsToDate.clear")}
              title={t("tsToDate.clear")}
            >
              <Eraser size={15} aria-hidden="true" />
            </MicroButton>
          </div>

          {parsed.error && (
            <p className="text-[0.875rem] text-danger">{t(`errors.${parsed.error}` as const)}</p>
          )}
        </div>

        {date && (
          <div className="mt-auto border-t border-border-grid bg-bg-readout buffer-well">
            <table className="w-full border-collapse">
              <tbody className="divide-y divide-border-grid">
                <tr>
                  <th
                    scope="row"
                    className="w-36 bg-bg-plate px-3.5 py-2 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                  >
                    {t("tsToDate.rows.local")}
                  </th>
                  <td className="px-3.5 py-2 font-mono text-[0.875rem] text-fg-primary tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-all">{localStr}</span>
                      <CopyButton getContent={() => localStr} />
                    </div>
                  </td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="w-36 bg-bg-plate px-3.5 py-2 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                  >
                    {t("tsToDate.rows.dayWeek")}
                  </th>
                  <td className="px-3.5 py-2 font-mono text-[0.875rem] text-fg-primary">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-all">{dayWeek}</span>
                      <CopyButton getContent={() => dayWeek} />
                    </div>
                  </td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="w-36 bg-bg-plate px-3.5 py-2 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                  >
                    {t("tsToDate.rows.relative")}
                  </th>
                  <td className="px-3.5 py-2 font-mono text-[0.875rem] text-fg-primary">
                    <RelativeTime date={date} locale={locale} />
                  </td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="relative w-36 bg-bg-plate px-3.5 py-2 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                  >
                    <div className="relative pr-4">
                      <select
                        value={tz}
                        onChange={(e) => setTz(e.target.value)}
                        aria-label={t("tsToDate.rows.timezone")}
                        className="w-full cursor-pointer appearance-none bg-transparent text-[0.8125rem] font-medium text-fg-primary focus:outline-none"
                      >
                        {COMMON_TIMEZONES.map((z) => (
                          <option key={z} value={z}>
                            {z.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={12}
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-fg-muted"
                      />
                    </div>
                  </th>
                  <td className="px-3.5 py-2 font-mono text-[0.875rem] text-fg-primary tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-all">{tzTimeStr}</span>
                      <CopyButton getContent={() => tzTimeStr} />
                    </div>
                  </td>
                </tr>
                {ROW_KEYS.map((k) => (
                  <tr key={k}>
                    <th
                      scope="row"
                      className="w-36 bg-bg-plate px-3.5 py-2 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                    >
                      {t(`tsToDate.rows.${k}` as const)}
                    </th>
                    <td className="px-3.5 py-2 font-mono text-[0.875rem] text-fg-primary tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 break-all">{rows[k]}</span>
                        <CopyButton getContent={() => rows[k]} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PaneFrame>
  );
}

function DateToTimestamp() {
  const t = useTranslations("unixtime");
  const tc = useTranslations("common");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [ms, setMs] = useState("0");
  const [tz, setTz] = useState<string>("local");

  const nowParts = useNowParts();
  const currentDate = date || nowParts?.date || "";
  const currentTime = time || nowParts?.time || "";
  const currentMs = ms !== "0" ? ms : (nowParts?.ms.toString() ?? "0");

  const buildTz: Tz = tz === "local" ? "local" : tz;
  const built = buildDate({
    date: currentDate,
    time: currentTime,
    ms: Number(currentMs),
    tz: buildTz,
  });
  const seconds = built ? Math.trunc(built.getTime() / 1000).toString() : "";
  const milliseconds = built ? built.getTime().toString() : "";

  function applyPreset(preset: Preset) {
    if (preset === "now") {
      const parts = presetParts("now", buildTz);
      setDate(parts.date);
      setTime(parts.time);
      setMs(parts.ms.toString());
      return;
    }
    const presetTz: Tz = preset === "todayMidnightUtc" ? "utc" : "local";
    const parts = presetParts(preset, presetTz);
    setDate(parts.date);
    setTime(parts.time);
    setMs(parts.ms.toString());
    if (presetTz === "utc") setTz("UTC");
    else setTz("local");
  }

  return (
    <PaneFrame
      label={t("dateToTs.title")}
      variant="output"
      actions={
        <>
          <MicroButton
            onClick={() => {
              applyPreset("now");
              showToast(t("toast.applied"), "success", 1500);
            }}
          >
            <Zap size={13} aria-hidden="true" />
            <span>{t("dateToTs.now")}</span>
          </MicroButton>
          <MicroButton
            onClick={() => {
              applyPreset("todayMidnightLocal");
              showToast(t("toast.applied"), "success", 1500);
            }}
          >
            <Clock size={13} aria-hidden="true" />
            <span>{t("dateToTs.todayLocal")}</span>
          </MicroButton>
          <MicroButton
            onClick={() => {
              applyPreset("todayMidnightUtc");
              showToast(t("toast.applied"), "success", 1500);
            }}
          >
            <Globe size={13} aria-hidden="true" />
            <span>{t("dateToTs.todayUtc")}</span>
          </MicroButton>
        </>
      }
    >
      <div className="flex flex-col flex-1" suppressHydrationWarning>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StyledInput
              label={t("dateToTs.dateLabel")}
              type="date"
              aria-label={t("dateToTs.dateLabel")}
              value={currentDate}
              onChange={(e) => setDate(e.target.value)}
              min="1970-01-01"
              max="9999-12-31"
              className="font-mono"
            />
            <StyledInput
              label={t("dateToTs.timeLabel")}
              type="time"
              step={1}
              aria-label={t("dateToTs.timeLabel")}
              value={currentTime}
              onChange={(e) => setTime(e.target.value)}
              className="font-mono"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="unixtime-ms-input"
                className="mb-1 block text-[0.8125rem] font-medium text-fg-secondary"
              >
                {t("dateToTs.msLabel")}
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="unixtime-ms-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label={t("dateToTs.msLabel")}
                  placeholder="0~999"
                  value={currentMs}
                  onChange={(e) => setMs(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                  className="w-full rounded-[3px] border border-border-control bg-bg-readout px-3 py-1.5 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none tabular-nums"
                />
                <MicroButton
                  onClick={() => {
                    setMs("0");
                    showToast(tc("reset"), "info", 1500);
                  }}
                  ariaLabel={tc("reset")}
                  title={tc("reset")}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                </MicroButton>
              </div>
            </div>

            <StyledSelect
              label={t("dateToTs.tzLegend")}
              value={tz}
              onChange={(e) => setTz(e.target.value)}
              aria-label={t("dateToTs.tzLegend")}
              className="font-mono"
            >
              <option value="local">{t("dateToTs.tzLocal")}</option>
              {COMMON_TIMEZONES.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </StyledSelect>
          </div>
        </div>

        {built && (
          <div className="mt-auto border-t border-border-grid bg-bg-readout buffer-well">
            <table className="w-full border-collapse">
              <tbody className="divide-y divide-border-grid">
                <tr>
                  <th
                    scope="row"
                    className="w-36 bg-bg-plate px-3.5 py-2.5 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                  >
                    {t("dateToTs.rows.seconds")}
                  </th>
                  <td className="px-3.5 py-2.5 font-mono text-[0.9375rem] font-medium text-fg-primary tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span>{seconds}</span>
                      <CopyButton getContent={() => seconds} />
                    </div>
                  </td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="w-36 bg-bg-plate px-3.5 py-2.5 text-left text-[0.8125rem] font-medium text-fg-secondary border-r border-border-grid"
                  >
                    {t("dateToTs.rows.milliseconds")}
                  </th>
                  <td className="px-3.5 py-2.5 font-mono text-[0.9375rem] font-medium text-fg-primary tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span>{milliseconds}</span>
                      <CopyButton getContent={() => milliseconds} />
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PaneFrame>
  );
}

function UnixtimeTechnicalNotes() {
  const t = useTranslations("unixtime");
  const items = [
    { titleKey: "descriptions.secMsTitle", bodyKey: "descriptions.secMs" },
    { titleKey: "descriptions.y2k38Title", bodyKey: "descriptions.y2k38" },
    { titleKey: "descriptions.tzTitle", bodyKey: "descriptions.tz" },
  ] as const;

  return (
    <div className="space-y-4">
      {items.map(({ titleKey, bodyKey }) => (
        <div key={titleKey}>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {t(titleKey)}
          </h2>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
            {t(bodyKey)}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function UnixtimePage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <WorkbenchFrame>
          <LiveClockStrip />
          <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
            <TimestampToDate />
            <DateToTimestamp />
          </div>
        </WorkbenchFrame>

        <DescriptionSection
          namespace="unixtime"
          extraSections={<UnixtimeTechnicalNotes />}
        />
        <RelatedTools currentTool="unixtime" />
      </div>
    </Layout>
  );
}
