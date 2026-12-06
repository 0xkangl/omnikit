export const routing = {
  locales: [
    "en",
    "zh-hans",
    "zh-hant",
    "ja",
    "ko",
    "es",
    "pt-br",
    "fr",
    "de",
    "ru",
  ],
  defaultLocale: "en",
} as const;

export type Locale = (typeof routing.locales)[number];

export function localizedPath(locale: string, path: string): string {
  if (locale === routing.defaultLocale) return path || "/";
  return `/${locale}${path === "/" ? "" : path}`;
}

export function parsePath(pathname: string): { locale: Locale; path: string } {
  const path = pathname.replace(/\/+$/, "") || "/";
  const first = path.split("/")[1];
  const locale = routing.locales.find(
    (value) => value !== routing.defaultLocale && value === first,
  );
  return locale
    ? { locale, path: path.slice(locale.length + 1) || "/" }
    : { locale: routing.defaultLocale, path };
}
