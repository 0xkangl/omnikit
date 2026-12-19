import { useTranslations } from "use-intl";
import {
  engines,
  escapeValue,
  formats,
  type Engine,
} from "../../libs/connection-string";

const examples = [
  "@",
  ":",
  "/",
  "?",
  "#",
  "%",
  "+",
  " ",
  "&",
  "=",
  ";",
  "{",
  "}",
  "[",
  "]",
  "$",
  ",",
  "'",
  '"',
  "\\",
  "!",
  "(",
  ")",
  "*",
];

export default function EscapingReference({ engine }: { engine: Engine }) {
  const t = useTranslations("connection-string");
  const columns = formats(engine);
  const notes: Partial<Record<Engine, string>> = {
    sqlserver: "sqlNote",
    mariadb: "mariaNote",
    clickhouse: "clickNote",
  };
  const note = notes[engine] ?? "uriNote";
  return (
    <details className="machined-frame mt-4">
      <summary className="min-h-11 cursor-pointer bg-bg-plate px-3 py-3 text-[0.875rem] leading-5 font-medium hover:text-signal-accent focus-visible:-outline-offset-2">
        <h2 className="inline">
          <span id="escape-heading">{t("reference")}</span>
          <span className="float-right ml-2 font-mono text-[0.8125rem] font-normal text-fg-muted">
            {engines[engine].name}
          </span>
        </h2>
      </summary>
      <div className="border-t border-border-grid">
        <p className="border-b border-border-grid bg-bg-plate px-3 py-2 text-[0.875rem] text-fg-secondary">
          {t(note)} {t("unicodeNote")}
        </p>
        <table
          aria-labelledby="escape-heading"
          className="w-full table-fixed text-left font-mono text-[0.8125rem]"
        >
          <thead className="bg-bg-rail font-sans text-fg-secondary">
            <tr>
              {[t("original"), ...columns, t("decoded")].map((label) => (
                <th key={label} scope="col" className="px-2 py-1.5 sm:px-3">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-bg-readout">
            {examples.map((raw) => {
              const display = raw === " " ? t("space") : raw;
              return (
                <tr
                  key={raw}
                  className="border-t border-border-grid odd:bg-bg-plate/60"
                >
                  <th scope="row" className="px-2 py-1 font-medium sm:px-3">
                    {display}
                  </th>
                  {columns.map((format) => {
                    const value = escapeValue(engine, format, raw);
                    return (
                      <td
                        key={format}
                        className="whitespace-pre-wrap px-2 py-1 [overflow-wrap:anywhere] sm:px-3"
                      >
                        {value === null ? (
                          <span className="font-sans text-warning">
                            {t("separate")}
                          </span>
                        ) : value === " " ? (
                          display
                        ) : (
                          value
                        )}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1 text-fg-secondary sm:px-3">
                    {display}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
