import { useTranslations } from "use-intl";
import { usePathname } from "@/i18n/navigation";
import { pathTrim } from "../utils/path";
import { TOOLS, getToolIconColor } from "../libs/tools";

/* 图纸标题栏:工具页统一页头。由路由匹配工具注册表自动渲染,非工具页返回 null */
export default function ToolMasthead() {
  const t = useTranslations("tools");
  const pathname = usePathname();
  const path = pathTrim(pathname);

  const tool = TOOLS.find((item) => item.path === path);
  if (!tool) return null;

  const Icon = tool.icon;
  const color = getToolIconColor(tool.path);

  return (
    <div className="container mx-auto px-4 pt-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `color-mix(in oklab, ${color} 12%, transparent)`,
              color,
            }}
            aria-hidden="true"
          >
            <Icon size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-xl md:text-2xl font-bold tracking-tight text-fg-primary">
              {t(`${tool.key}.shortTitle`)}
            </h1>
            <p className="mt-0.5 text-sm leading-relaxed text-fg-secondary line-clamp-2">
              {t(`${tool.key}.description`)}
            </p>
          </div>
        </div>

        <span className="hidden shrink-0 font-mono text-[11px] text-accent-cyan/70 md:block">
          {tool.path}
        </span>
      </div>

      <div className="scale-bar mt-4" aria-hidden="true" />
    </div>
  );
}
