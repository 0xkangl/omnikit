import type { CSSProperties } from "react";

export const omniKitJsonTheme: CSSProperties = {
  "--w-rjv-background-color": "transparent",
  "--w-rjv-color": "var(--fg-primary)",
  "--w-rjv-type-string-color": "var(--status-ok)",
  "--w-rjv-type-int-color": "var(--signal-accent)",
  "--w-rjv-type-float-color": "var(--signal-accent)",
  "--w-rjv-type-bigint-color": "var(--signal-accent)",
  "--w-rjv-type-boolean-color": "var(--status-info)",
  "--w-rjv-type-null-color": "var(--fg-muted)",
  "--w-rjv-type-undefined-color": "var(--fg-muted)",
  "--w-rjv-type-nan-color": "var(--fg-muted)",
  "--w-rjv-arrow-color": "var(--json-arrow)",
  "--w-rjv-info-color": "var(--fg-muted)",
  "--w-rjv-update-color": "var(--signal-accent)",
  "--w-rjv-line-color": "var(--border-grid)",
  "--w-rjv-curlybraces-color": "var(--json-brace)",
  "--w-rjv-brackets-color": "var(--json-brace)",
  "--w-rjv-colon-color": "var(--json-punctuation)",
} as CSSProperties;
