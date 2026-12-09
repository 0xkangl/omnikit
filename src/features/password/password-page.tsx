import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  memorable_capitalize_checked,
  memorable_full_words_checked,
  random_uppercase_checked,
  random_lowercase_checked,
  random_numbers_checked,
  random_symbols_checked,
  random_avoid_amibugous_checked,
  printPassword,
  maskPassword,
  copyPassword,
  generate,
  characters_symbols,
  symbols_common_1,
  symbols_common_2,
  defaultCharacters,
  defaultLength,
  PasswordLength,
  PasswordType,
} from "../../libs/password/main";
import { showToast } from "../../libs/toast";
import Layout from "../../components/layout";
import { useTranslations } from "use-intl";
import { CopyButton } from "../../components/ui/copy-btn";
import { Button } from "../../components/ui/button";
import { StyledCheckbox } from "../../components/ui/input";
import { NeonTabs } from "../../components/ui/tabs";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  RangeNumberInput,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import { analyzeStrength } from "../../libs/password/strength";
import type { StrengthResult } from "../../libs/password/strength";
import { RefreshCw, Trash2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const DEFAULT_TYPE: PasswordType = "Random";
const ALERT_COPY_TIMEOUT = 2000;
const ALERT_GEN_TIMEOUT = 1000;

function getScoreStyle(score: 0 | 1 | 2 | 3 | 4) {
  const styles = [
    { width: "20%", color: "var(--status-err)", textClass: "text-danger", label: "strengthVeryWeak" },
    { width: "40%", color: "var(--status-err)", textClass: "text-danger", label: "strengthWeak" },
    { width: "60%", color: "var(--status-warn)", textClass: "text-warning", label: "strengthFair" },
    { width: "80%", color: "var(--status-ok)", textClass: "text-success", label: "strengthStrong" },
    { width: "100%", color: "var(--status-ok)", textClass: "text-success", label: "strengthVeryStrong" },
  ];
  return styles[score];
}

function formatCrackTime(
  result: StrengthResult,
  t: ReturnType<typeof useTranslations<"password">>,
): string {
  if (result.crackTimeUnit === "instant") {
    return t("crackTimeInstant");
  }
  const unitKey = `crackTime${result.crackTimeUnit.charAt(0).toUpperCase()}${result.crackTimeUnit.slice(1)}`;
  return t(unitKey, { n: result.crackTimeValue });
}

function StrengthMeter({
  password,
  precomputed,
}: {
  password: string;
  precomputed?: StrengthResult | null;
}) {
  const t = useTranslations("password");
  const [analyzed, setAnalyzed] = useState<StrengthResult | null>(null);

  useEffect(() => {
    if (precomputed !== undefined) return;
    if (!password) return;
    let cancelled = false;
    analyzeStrength(password).then((res) => {
      if (!cancelled) setAnalyzed(res);
    });
    return () => {
      cancelled = true;
    };
  }, [password, precomputed]);

  const result = precomputed !== undefined ? precomputed : password ? analyzed : null;

  if (!password || !result) {
    return (
      <div className="border-t border-border-grid bg-bg-plate">
        <div className="h-1.5 w-full bg-bg-rail" />
        <div className="flex min-h-[2.25rem] items-center justify-between px-4 py-1.5 text-[0.8125rem] font-mono text-fg-muted">
          <span>—</span>
          <span className="tabular-nums">0 / 4</span>
        </div>
      </div>
    );
  }

  const style = getScoreStyle(result.score);
  const crackTime = formatCrackTime(result, t);

  return (
    <div className="border-t border-border-grid bg-bg-plate">
      <div className="h-1.5 w-full bg-bg-rail overflow-hidden">
        <div
          className="h-full transition-[width,background-color] duration-200"
          style={{ width: style.width, backgroundColor: style.color }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-[0.8125rem]">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className={`font-semibold ${style.textClass}`}>{t(style.label)}</span>
          <span className="font-mono text-fg-primary font-medium">{crackTime}</span>
          <span className="text-fg-muted">{t("crackTimeLabel")}</span>
        </div>
        <span className="font-mono text-fg-muted tabular-nums">{result.score} / 4</span>
      </div>
    </div>
  );
}

function Checker({ initialInput }: { initialInput: string }) {
  const t = useTranslations("password");
  const tc = useTranslations("common");
  const [input, setInput] = useState(initialInput);
  const [prevInitial, setPrevInitial] = useState(initialInput);
  if (initialInput !== prevInitial) {
    setPrevInitial(initialInput);
    setInput(initialInput);
  }
  const [visible, setVisible] = useState(false);
  const [result, setResult] = useState<StrengthResult | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!input) return;
    let cancelled = false;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      analyzeStrength(input).then((res) => {
        if (!cancelled) setResult(res);
      });
    }, 300);
    return () => {
      cancelled = true;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [input]);

  const activeResult = input ? result : null;

  return (
    <WorkbenchFrame>
      <PaneFrame
        label={t("tabChecker")}
        variant="input"
        actions={
          <>
            <MicroButton
              onClick={() => setVisible(!visible)}
              ariaLabel={visible ? t("hidePassword") : t("showPassword")}
              active={visible}
            >
              {visible ? (
                <EyeOff size={14} aria-hidden="true" />
              ) : (
                <Eye size={14} aria-hidden="true" />
              )}
              <span>{visible ? t("hidePassword") : t("showPassword")}</span>
            </MicroButton>
            <MicroButton
              onClick={() => setInput("")}
              disabled={!input}
              danger
              ariaLabel={tc("clear")}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>{tc("clear")}</span>
            </MicroButton>
          </>
        }
      >
        <div className="bg-bg-readout buffer-well px-4 py-5">
          <input
            type={visible ? "text" : "password"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("enterPassword")}
            aria-label={t("enterPassword")}
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-mono text-[1.125rem] sm:text-[1.375rem] text-fg-primary placeholder:text-fg-muted focus:outline-none"
          />
        </div>

        <StrengthMeter password={input} precomputed={activeResult} />

        {activeResult && (activeResult.warningKey || activeResult.suggestionKeys.length > 0) && (
          <div className="border-t border-border-grid bg-bg-plate p-4 space-y-3">
            {activeResult.warningKey && (
              <div className="border-l-2 border-danger bg-bg-readout px-3.5 py-2.5 text-[0.875rem] text-danger">
                {t.has(activeResult.warningKey)
                  ? t(activeResult.warningKey)
                  : activeResult.warningKey}
              </div>
            )}

            {activeResult.suggestionKeys.length > 0 && (
              <ul className="space-y-1.5 text-[0.875rem] text-fg-secondary">
                {activeResult.suggestionKeys.map((key, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-fg-muted select-none" aria-hidden="true">
                      —
                    </span>
                    <span>{t.has(key) ? t(key) : key}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </PaneFrame>
    </WorkbenchFrame>
  );
}

function Generator({
  onCheckPassword,
}: {
  onCheckPassword: (password: string) => void;
}) {
  const t = useTranslations("password");
  const tc = useTranslations("common");
  const [passwordType, setPasswordType] = useState<PasswordType>(DEFAULT_TYPE);
  const [characters, setCharacters] = useState<number>(defaultCharacters(DEFAULT_TYPE));
  const [selectedSymbols, setSelectedSymbols] = useState<string>(characters_symbols);
  const [passwordLength, setPasswordLength] = useState<PasswordLength>(defaultLength(DEFAULT_TYPE));
  const [visible, setVisible] = useState<boolean>(true);
  const [password, setPassword] = useState<string[]>([]);

  const didInit = useRef(false);
  useEffect(() => {
    if (!didInit.current) {
      didInit.current = true;
      setPassword(
        generate(DEFAULT_TYPE, defaultCharacters(DEFAULT_TYPE), defaultLength(DEFAULT_TYPE).current),
      );
    }
  }, []);

  function onTypeChange(nextType: PasswordType) {
    if (nextType === passwordType) return;
    const newChars = defaultCharacters(nextType);
    const newLength = defaultLength(nextType);

    setPasswordType(nextType);
    setCharacters(newChars);
    setPasswordLength(newLength);
    setPassword(generate(nextType, newChars, newLength.current, selectedSymbols));
  }

  function bitOperate(currentValue: number, checked: boolean, checkedValue: number) {
    return checked ? currentValue | checkedValue : currentValue & ~checkedValue;
  }

  function onCheckBoxChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, checked } = event.target;
    let chars = characters;
    switch (name) {
      case "uppercase":
        chars = bitOperate(chars, checked, random_uppercase_checked);
        break;
      case "lowercase":
        chars = bitOperate(chars, checked, random_lowercase_checked);
        break;
      case "symbols":
        chars = bitOperate(chars, checked, random_symbols_checked);
        break;
      case "numbers":
        chars = bitOperate(chars, checked, random_numbers_checked);
        break;
      case "avoidAmibugous":
        chars = bitOperate(chars, checked, random_avoid_amibugous_checked);
        break;
      case "capitalize":
        chars = bitOperate(chars, checked, memorable_capitalize_checked);
        break;
      case "fullwords":
        chars = bitOperate(chars, checked, memorable_full_words_checked);
        break;
      default:
        return;
    }
    if (passwordType === "Memorable" || (chars !== 0 && chars !== random_avoid_amibugous_checked)) {
      setCharacters(chars);
      setPassword(generate(passwordType, chars, passwordLength.current, selectedSymbols));
    }
  }

  function applySymbols(symbols: string) {
    setSelectedSymbols(symbols);
    setPassword(generate(passwordType, characters, passwordLength.current, symbols));
  }

  function onSymbolToggle(symbol: string) {
    const isSelected = selectedSymbols.includes(symbol);
    if (isSelected && selectedSymbols.length === 1) {
      return;
    }
    const next = characters_symbols
      .split("")
      .filter((ch) => (ch === symbol ? !isSelected : selectedSymbols.includes(ch)))
      .join("");
    applySymbols(next);
  }

  const passwordText = password.length ? copyPassword(passwordType, password) : "";

  function generateAction() {
    const next = generate(passwordType, characters, passwordLength.current, selectedSymbols);
    setPassword(next);
    showToast(tc("generated"), "info", ALERT_GEN_TIMEOUT, "generatedAlert");
  }

  function setLength(length: number) {
    setPasswordLength({
      current: length,
      min: passwordLength.min,
      max: passwordLength.max,
    });
    setPassword(generate(passwordType, characters, length, selectedSymbols));
  }

  return (
    <section id="generator">
      <WorkbenchFrame>
        {/* Hero Readout Stage */}
        <div className="bg-bg-readout buffer-well">
          <div className="flex items-center gap-3 px-4 py-6 sm:px-5 sm:py-7">
            <div
              className="min-w-0 flex-1 break-all font-mono text-[1.25rem] sm:text-[1.625rem] font-medium leading-snug text-fg-primary"
              dangerouslySetInnerHTML={{
                __html:
                  password.length > 0
                    ? visible
                      ? printPassword(passwordType, password)
                      : maskPassword(passwordType, password)
                    : "",
              }}
            />
            <div className="flex shrink-0 items-center border-l border-border-grid pl-3">
              <MicroButton
                onClick={() => setVisible(!visible)}
                ariaLabel={visible ? t("hidePassword") : t("showPassword")}
                active={!visible}
              >
                {visible ? (
                  <EyeOff size={15} aria-hidden="true" />
                ) : (
                  <Eye size={15} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {visible ? t("hidePassword") : t("showPassword")}
                </span>
              </MicroButton>
            </div>
          </div>
          <StrengthMeter password={passwordText} />
        </div>

        {/* Control Deck */}
        <ControlDeck className="border-t border-border-grid">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="md" onClick={generateAction}>
              <RefreshCw size={15} aria-hidden="true" />
              {t("generatePassword")}
            </Button>
            <CopyButton
              getContent={() => passwordText}
              label={t("copyPassword")}
              variant="secondary"
              size="md"
              timeout={ALERT_COPY_TIMEOUT}
              alwaysShow
            />
            <Button
              variant="outline"
              size="md"
              onClick={() => onCheckPassword(copyPassword(passwordType, password))}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              {t("checkThisPassword")}
            </Button>
          </div>

          <SwitchTrack<PasswordType>
            role="group"
            ariaLabel={t("customizeYourPassword")}
            value={passwordType}
            onChange={onTypeChange}
            options={[
              { value: "Random", label: t("random") },
              { value: "Memorable", label: t("memorable") },
            ]}
          />
        </ControlDeck>

        {/* Flush Split Settings Panel */}
        <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
          <PaneFrame
            label={t("passwordLength")}
            meta={`${passwordLength.min}–${passwordLength.max}`}
            variant="output"
          >
            <div className="p-4 space-y-2.5">
              <RangeNumberInput
                label={t("passwordLength")}
                hideLabel
                min={passwordLength.min}
                max={passwordLength.max}
                step={1}
                value={passwordLength.current}
                onChange={setLength}
              />
              <div className="flex items-center justify-between font-mono text-[0.8125rem] text-fg-muted tabular-nums">
                <span>{passwordLength.min}</span>
                <span>{passwordLength.max}</span>
              </div>
            </div>
          </PaneFrame>

          <PaneFrame label={t("customizeYourPassword")} variant="output">
            <div className="p-4">
              {passwordType === "Random" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <StyledCheckbox
                      label={t("uppercase")}
                      checked={(characters & random_uppercase_checked) !== 0}
                      id="uppercaseCheck"
                      name="uppercase"
                      onChange={onCheckBoxChange}
                    />
                    <StyledCheckbox
                      label={t("lowercase")}
                      checked={(characters & random_lowercase_checked) !== 0}
                      id="lowercaseCheck"
                      name="lowercase"
                      onChange={onCheckBoxChange}
                    />
                    <StyledCheckbox
                      label={t("numbers")}
                      checked={(characters & random_numbers_checked) !== 0}
                      id="numbersCheck"
                      name="numbers"
                      onChange={onCheckBoxChange}
                    />
                    <StyledCheckbox
                      label={t("symbols")}
                      checked={(characters & random_symbols_checked) !== 0}
                      id="symoblsCheck"
                      name="symbols"
                      onChange={onCheckBoxChange}
                    />
                  </div>
                  <div className="border-t border-border-grid pt-2.5">
                    <StyledCheckbox
                      label={t("avoidAmbiguous")}
                      checked={(characters & random_avoid_amibugous_checked) !== 0}
                      id="avoidAmibugousCheck"
                      name="avoidAmibugous"
                      onChange={onCheckBoxChange}
                    />
                  </div>

                  {(characters & random_symbols_checked) !== 0 && (
                    <div className="border-t border-border-grid pt-3 space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: t("symbolsCommon1"), value: symbols_common_1 },
                          { label: t("symbolsCommon2"), value: symbols_common_2 },
                          { label: t("symbolsAll"), value: characters_symbols },
                        ].map((preset) => (
                          <MicroButton
                            key={preset.value}
                            active={selectedSymbols === preset.value}
                            onClick={() => applySymbols(preset.value)}
                          >
                            {preset.label}
                          </MicroButton>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {characters_symbols.split("").map((symbol) => {
                          const isSelected = selectedSymbols.includes(symbol);
                          return (
                            <button
                              key={symbol}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onSymbolToggle(symbol)}
                              className={`h-8 w-8 rounded-[2px] border font-mono text-[0.8125rem] font-medium transition-[background-color,border-color,color] duration-100 cursor-pointer ${
                                isSelected
                                  ? "border-signal-accent bg-bg-readout text-fg-primary bevel-cap"
                                  : "border-border-grid bg-bg-chassis text-fg-muted hover:border-border-control hover:text-fg-primary"
                              }`}
                            >
                              {symbol}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <StyledCheckbox
                    label={t("capitalize")}
                    checked={(characters & memorable_capitalize_checked) !== 0}
                    id="capitalizeCheck"
                    name="capitalize"
                    onChange={onCheckBoxChange}
                  />
                  <StyledCheckbox
                    label={t("fullWords")}
                    checked={(characters & memorable_full_words_checked) !== 0}
                    id="fullwordsCheck"
                    name="fullwords"
                    onChange={onCheckBoxChange}
                  />
                </div>
              )}
            </div>
          </PaneFrame>
        </div>
      </WorkbenchFrame>
    </section>
  );
}

export default function PasswordPage() {
  const t = useTranslations("password");
  const [activeTab, setActiveTab] = useState(0);
  const [checkerInput, setCheckerInput] = useState("");

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <NeonTabs
          selectedIndex={activeTab}
          onChange={setActiveTab}
          tabs={[
            {
              label: t("tabGenerator"),
              content: (
                <Generator
                  onCheckPassword={(pw) => {
                    setCheckerInput(pw);
                    setActiveTab(1);
                  }}
                />
              ),
            },
            {
              label: t("tabChecker"),
              content: <Checker initialInput={checkerInput} />,
            },
          ]}
        />
        <DescriptionSection namespace="password" howToStepCount={5} faqCount={3} />
        <RelatedTools currentTool="password" />
      </div>
    </Layout>
  );
}
