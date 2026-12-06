import { createTranslator, type AbstractIntlMessages } from "use-intl/core";
import { routing } from "../i18n/routing";
import { CATEGORY_SLUGS, TOOLS } from "./tools";
import { SITE_URL, localizedSiteUrl } from "./site";

const ogLocales: Record<string, string> = {
  en: "en_US",
  "zh-hans": "zh_CN",
  "zh-hant": "zh_TW",
  ja: "ja_JP",
  ko: "ko_KR",
  es: "es_ES",
  "pt-br": "pt_BR",
  fr: "fr_FR",
  de: "de_DE",
  ru: "ru_RU",
};

export function pageMeta(
  locale: string,
  path: string,
  messages: AbstractIntlMessages,
) {
  const tool = TOOLS.find((item) => item.path === path);
  const category = Object.entries(CATEGORY_SLUGS).find(
    ([, slug]) => "/" + slug === path,
  );
  const namespace = tool
    ? "tools." + tool.key
    : category
      ? "categories." + category[0]
      : path === "/"
        ? "home"
        : path.split("/").pop()!;
  const t = createTranslator({ locale, messages, namespace });
  const title = t("title");
  return {
    title: path === "/" ? title : title + " | OmniKit",
    description: t(tool || category ? "description" : "metaDescription"),
    canonical: localizedSiteUrl(locale, path),
    alternates: Object.fromEntries<string>([
      ["x-default", localizedSiteUrl("en", path)],
      ...routing.locales.map(
        (language) => [language, localizedSiteUrl(language, path)] as const,
      ),
    ]),
    image: SITE_URL + "/og-image.png",
    ogLocale: ogLocales[locale],
  };
}
