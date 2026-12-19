import { Check, Info } from "lucide-react";
import { useTranslations } from "use-intl";
import { engines, type Engine } from "../../libs/connection-string";

interface TlsOption {
  value: string;
  label: string;
  meaning: string;
  scenario: string;
}

export function useTlsOptions(engine: Engine, srv = false): TlsOption[] {
  const t = useTranslations("connection-string");
  return engines[engine].modes.map((value) => {
    const key = value || (srv ? "srvDefault" : "default");
    const prefix = `guide.${engine}.${key}`;
    let label = value || t(key);
    if (value === "true" || value === "false") {
      label = t(value === "true" ? "enabled" : "disabled") + " (" + value + ")";
    }
    return {
      value,
      label,
      meaning: t(prefix + ".meaning"),
      scenario: t(prefix + ".scenario"),
    };
  });
}

interface Props {
  options: TlsOption[];
  selected: string;
  onSelect: (mode: string) => void;
}

export default function TlsGuide({ options, selected, onSelect }: Props) {
  const t = useTranslations("connection-string.guide");
  const current = options.find((option) => option.value === selected)!;
  return (
    <div className="relative border-b border-border-grid bg-bg-plate px-3 py-2.5 text-[0.8125rem] leading-relaxed text-fg-secondary">
      <div className="flex items-start gap-2 lg:pr-56">
        <Info
          size={15}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-fg-muted"
        />
        <p id="tls-description" aria-live="polite" aria-atomic="true">
          {current.meaning} {current.scenario}
        </p>
      </div>
      <details>
        <summary className="mt-1.5 w-fit cursor-pointer font-medium text-fg-primary hover:text-signal-accent lg:absolute lg:top-2.5 lg:right-3 lg:mt-0">
          {t("compare")}
        </summary>
        <div className="mt-2.5 overflow-hidden rounded-[3px] border border-border-grid">
          <table aria-label={t("title")} className="w-full text-left">
            <thead className="bg-bg-rail max-sm:sr-only">
              <tr>
                {["option", "meaning", "scenario"].map((key) => (
                  <th
                    key={key}
                    scope="col"
                    className="px-3 py-1.5 font-semibold"
                  >
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-grid bg-bg-readout">
              {options.map((option) => {
                const active = option.value === selected;
                return (
                  <tr
                    key={option.value}
                    className={`align-top max-sm:grid max-sm:gap-1 max-sm:p-3 ${active ? "bg-bg-plate" : ""}`}
                  >
                    <th
                      scope="row"
                      className="font-medium sm:w-44 sm:px-3 sm:py-2"
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelect(option.value)}
                        className={`inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-[3px] border px-2 font-mono text-[0.75rem] whitespace-nowrap text-fg-primary hover:border-signal-accent ${active ? "border-signal-accent" : "border-border-control bg-bg-plate bevel-cap"}`}
                      >
                        {active && (
                          <Check
                            size={13}
                            aria-hidden="true"
                            className="text-signal-accent"
                          />
                        )}
                        {option.label}
                      </button>
                    </th>
                    <td className="sm:w-2/5 sm:px-3 sm:py-2">
                      {option.meaning}
                    </td>
                    <td className="sm:px-3 sm:py-2">
                      <span className="font-semibold sm:hidden">
                        {t("scenario")} ·{" "}
                      </span>
                      {option.scenario}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-border-grid px-3 py-2 text-fg-muted">
            {t("note")}
          </p>
        </div>
      </details>
    </div>
  );
}
