import { useTranslations } from "use-intl";
import { usePathname } from "@/i18n/navigation";
import { pathTrim } from "../utils/path";
import { TOOLS } from "../libs/tools";

export default function ToolMasthead() {
  const t = useTranslations("tools");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const path = pathTrim(pathname);

  const tool = TOOLS.find((item) => item.path === path);
  if (!tool) return null;

  const trustNote = tool.fileBased
    ? tc("alert.filesNotTransferred")
    : tc("alert.notTransferred");

  return (
    <header className="mx-auto max-w-7xl px-4 pt-4 pb-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-[1.375rem] font-semibold leading-tight tracking-[-0.025em] text-fg-primary">
            {t(`${tool.key}.shortTitle`)}
          </h1>
          <p className="text-[0.875rem] text-fg-secondary">
            {t(`${tool.key}.summary`)}
          </p>
        </div>
        <p className="font-mono text-[0.8125rem] text-fg-muted">
          {tool.spec} · {trustNote}
        </p>
      </div>
    </header>
  );
}
