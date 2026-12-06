import { localizedPath } from "../i18n/routing";

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || "https://omnikit.run"
).replace(/\/+$/, "");

export function localizedSiteUrl(locale: string, path: string) {
  const pathname = localizedPath(locale, path);
  return SITE_URL + (pathname === "/" ? "" : pathname);
}
