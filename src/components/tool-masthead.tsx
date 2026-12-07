import { useTranslations } from "use-intl";
import { usePathname } from "@/i18n/navigation";
import { pathTrim } from "../utils/path";
import { TOOLS } from "../libs/tools";


export default function ToolMasthead() {
  const t = useTranslations("tools");
  const pathname = usePathname();
  const path = pathTrim(pathname);

  const tool = TOOLS.find((item) => item.path === path);
  if (!tool) return null;

  return (
    <header className="container mx-auto px-4 pt-6 md:pt-9">
      <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
        {t(`${tool.key}.shortTitle`)}
      </h1>
      <p className="mt-1.5 border-b border-border-default pb-4 text-sm text-fg-secondary">
        {t(`${tool.key}.summary`)}
      </p>
    </header>
  );
}
