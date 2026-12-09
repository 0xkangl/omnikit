import { useState } from "react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import { CopyButton } from "../../components/ui/copy-btn";
import {
  ControlDeck,
  PaneFrame,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import {
  type Radix,
  type BitWidth,
  DEFAULT_VALUE,
  DEFAULT_BIT_WIDTH,
  BIT_MASKS,
  parseInput,
  formatValue,
  getAsciiInfo,
  getBits,
  bitsToValue,
  getReferenceTable,
} from "../../libs/numbase/main";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const PANELS: Array<{ radix: Radix; labelKey: string; prefix: string }> = [
  { radix: 10, labelKey: "decimal", prefix: "DEC" },
  { radix: 16, labelKey: "hexadecimal", prefix: "HEX 0x" },
  { radix: 8, labelKey: "octal", prefix: "OCT 0o" },
  { radix: 2, labelKey: "binary", prefix: "BIN 0b" },
];

const BIT_WIDTHS: BitWidth[] = [8, 16, 32, 64];
const referenceData = getReferenceTable();

function ConversionPanel({
  label,
  prefix,
  value,
  radix,
  bitWidth,
  error,
  draft,
  onInputChange,
  onBlur,
}: {
  label: string;
  prefix: string;
  value: bigint;
  radix: Radix;
  bitWidth: BitWidth;
  error: string | null;
  draft?: string;
  onInputChange: (input: string) => void;
  onBlur: () => void;
}) {
  const displayValue = formatValue(value, radix, bitWidth);

  return (
    <PaneFrame
      label={label}
      meta={prefix}
      variant="input"
      actions={<CopyButton getContent={() => displayValue} />}
    >
      <div
        className={`flex flex-1 flex-col bg-bg-readout buffer-well focus-within:ring-1 focus-within:ring-inset ${
          error ? "focus-within:ring-danger" : "focus-within:ring-signal-accent"
        }`}
      >
        <input
          type="text"
          value={draft ?? displayValue}
          aria-label={label}
          onBlur={onBlur}
          onChange={(e) => onInputChange(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          className="w-full bg-transparent px-4 py-3.5 font-mono text-[1rem] font-medium text-fg-primary tabular-nums focus:outline-none"
        />
        {error && (
          <div className="border-t border-border-grid bg-bg-plate px-4 py-1.5 text-[0.8125rem] text-danger">
            {error}
          </div>
        )}
      </div>
    </PaneFrame>
  );
}

function BitVisualEditor({
  value,
  bitWidth,
  onBitToggle,
}: {
  value: bigint;
  bitWidth: BitWidth;
  onBitToggle: (index: number) => void;
}) {
  const bits = getBits(value, bitWidth);
  const nibbleCount = bitWidth / 4;

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-3 p-4">
      {Array.from({ length: nibbleCount }, (_, nibbleIdx) => {
        const start = nibbleIdx * 4;
        const msb = bitWidth - 1 - start;
        const lsb = msb - 3;

        return (
          <div
            key={nibbleIdx}
            className="flex flex-col gap-1 rounded-[3px] border border-border-grid bg-bg-chassis p-1.5"
          >
            <div className="flex items-center justify-between px-0.5 font-mono text-[0.8125rem] text-fg-muted tabular-nums select-none">
              <span>{msb}</span>
              <span>{lsb}</span>
            </div>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3].map((offset) => {
                const i = start + offset;
                const bit = bits[i];
                const bitPosition = bitWidth - 1 - i;
                const isActive = bit === 1;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={isActive}
                    title={`#${bitPosition}`}
                    onClick={() => onBitToggle(i)}
                    className={`flex h-8 w-8 items-center justify-center rounded-[2px] border font-mono text-[0.875rem] font-semibold tabular-nums transition-[background-color,border-color,color] duration-100 cursor-pointer ${
                      isActive
                        ? "border-signal-accent bg-cta-bg text-cta-fg bevel-cap"
                        : "border-border-control bg-bg-readout text-fg-muted hover:border-fg-secondary hover:text-fg-primary"
                    }`}
                  >
                    {bit}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ReferenceTable() {
  const t = useTranslations("numbase");
  return (
    <div className="space-y-2.5">
      <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
        {t("referenceTitle")}
      </h2>
      <div className="machined-frame overflow-x-auto">
        <table className="w-full table-fixed border-collapse bg-bg-readout font-mono text-[0.875rem]">
          <thead>
            <tr className="border-b border-border-grid bg-bg-plate text-[0.8125rem] text-fg-secondary">
              <th className="px-3 py-2 text-start font-semibold">{t("refDec")}</th>
              <th className="px-3 py-2 text-start font-semibold">{t("refHex")}</th>
              <th className="px-3 py-2 text-start font-semibold">{t("refOct")}</th>
              <th className="px-3 py-2 text-start font-semibold">{t("refBin")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-grid text-fg-primary">
            {referenceData.map((row, idx) => (
              <tr key={idx} className="even:bg-bg-plate">
                <td className="px-3 py-2 tabular-nums">{row.dec}</td>
                <td className="px-3 py-2 font-semibold text-signal-accent">{row.hex}</td>
                <td className="px-3 py-2 tabular-nums">{row.oct}</td>
                <td className="px-3 py-2 tabular-nums">{row.bin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TwosComplementSection() {
  const t = useTranslations("numbase");
  return (
    <div>
      <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
        {t("descriptions.twosComplementTitle")}
      </h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
        {t("descriptions.twosComplement")}
      </p>
    </div>
  );
}

function Converter() {
  const t = useTranslations("numbase");
  const tc = useTranslations("common");
  const [value, setValue] = useState<bigint>(DEFAULT_VALUE);
  const [bitWidth, setBitWidth] = useState<BitWidth>(DEFAULT_BIT_WIDTH);
  const [activeError, setActiveError] = useState<{
    radix: Radix;
    message: string;
  } | null>(null);
  const [draft, setDraft] = useState<{ radix: Radix; text: string } | null>(null);

  const asciiInfo = getAsciiInfo(value);
  const numValue = Number(value);

  function handleInputChange(input: string, radix: Radix) {
    setDraft({ radix, text: input });
    const trimmed = input.trim();
    if (!trimmed) {
      setValue(0n);
      setActiveError(null);
      return;
    }

    const result = parseInput(radix === 2 ? trimmed.replaceAll(" ", "") : trimmed, radix, bitWidth);
    if (result.error) {
      setActiveError({ radix, message: tc("invalidInput") });
      return;
    }

    setValue(result.value);
    setActiveError(null);
  }

  function handleBitToggle(index: number) {
    const bits = getBits(value, bitWidth);
    bits[index] = bits[index] === 1 ? 0 : 1;
    const newValue = bitsToValue(bits, bitWidth);
    setValue(newValue);
    setActiveError(null);
  }

  function handleBitWidthChange(newWidth: BitWidth) {
    const masked = value & BIT_MASKS[newWidth];
    setValue(masked);
    setBitWidth(newWidth);
    setActiveError(null);
  }

  return (
    <WorkbenchFrame>
      <ControlDeck>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[0.8125rem] font-medium text-fg-secondary">{t("bitWidth")}</span>
          <SwitchTrack<BitWidth>
            role="radiogroup"
            ariaLabel={t("bitWidth")}
            value={bitWidth}
            onChange={handleBitWidthChange}
            options={BIT_WIDTHS.map((w) => ({ value: w, label: String(w) }))}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[0.8125rem]">
          <span className="text-fg-muted">{t("asciiChar")}</span>
          <span className="rounded-[2px] border border-border-grid bg-bg-readout px-2 py-0.5 font-semibold text-signal-accent">
            {asciiInfo.char || "—"}
          </span>
          <span className="text-fg-secondary tabular-nums">{asciiInfo.codePoint}</span>
          {numValue < 0 || numValue > 127 ? <span className="text-fg-muted">—</span> : null}
        </div>
      </ControlDeck>

      {/* 4-Base Synchronized Grid */}
      <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
        {PANELS.map((panel) => (
          <ConversionPanel
            key={panel.radix}
            label={t(panel.labelKey)}
            prefix={panel.prefix}
            value={value}
            radix={panel.radix}
            bitWidth={bitWidth}
            error={activeError && activeError.radix === panel.radix ? activeError.message : null}
            draft={draft?.radix === panel.radix ? draft.text : undefined}
            onBlur={() => {
              setDraft(null);
              setActiveError(null);
            }}
            onInputChange={(input) => handleInputChange(input, panel.radix)}
          />
        ))}
      </div>

      {/* Interactive Machined Bit Inspector */}
      <div className="border-t border-border-grid">
        <PaneFrame label={t("binary")} meta={`${bitWidth}-bit`} variant="output">
          <BitVisualEditor value={value} bitWidth={bitWidth} onBitToggle={handleBitToggle} />
        </PaneFrame>
      </div>
    </WorkbenchFrame>
  );
}

export default function NumbasePage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <Converter />
        <DescriptionSection
          namespace="numbase"
          extraSections={
            <>
              <TwosComplementSection />
              <ReferenceTable />
            </>
          }
        />
        <RelatedTools currentTool="numbase" />
      </div>
    </Layout>
  );
}
