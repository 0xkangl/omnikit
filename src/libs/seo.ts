import { createTranslator, type AbstractIntlMessages } from "use-intl/core";
import { DEFAULT_LOCALE } from "../i18n/messages";
import { TOOLS } from "./tools";
import { SITE_URL, siteUrl } from "./site";

export function pageMeta(
  path: string,
  messages: AbstractIntlMessages,
) {
  const tool = TOOLS.find((item) => item.path === path);
  const namespace = tool ? "tools." + tool.key : path.split("/").pop() || "home";
  const t = createTranslator({ locale: DEFAULT_LOCALE, messages, namespace });
  const title = t("title");
  return {
    title: path === "/" ? title : title + " | OmniKit",
    description: t(tool ? "description" : "metaDescription"),
    canonical: siteUrl(path),
    image: SITE_URL + "/og-image.png",
    ogLocale: "en_US",
  };
}
