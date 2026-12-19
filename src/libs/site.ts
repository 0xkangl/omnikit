export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || "https://omnikit.run"
).replace(/\/+$/, "");

export const COPYRIGHT_URL = "https://0xkangl.com";

export const CONTACT_EMAIL = "contact@omnikit.run";

export function siteUrl(path: string): string {
  return SITE_URL + (path === "/" ? "" : path);
}
