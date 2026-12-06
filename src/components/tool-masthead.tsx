import { useLocale, useTranslations } from "use-intl";
import { usePathname } from "@/i18n/navigation";
import { pathTrim } from "../utils/path";
import { TOOLS, TOOL_CATEGORIES, CATEGORY_SLUGS, getToolIconColor } from "../libs/tools";

/* 图纸标题栏:工具页统一页头。由路由匹配工具注册表自动渲染,非工具页返回 null */
export default function ToolMasthead() {
  const t = useTranslations("tools");
  const locale = useLocale();
  const pathname = usePathname();
  const path = pathTrim(pathname);

  const tool = TOOLS.find((item) => item.path === path);
  if (!tool) return null;

  const category = TOOL_CATEGORIES.find((c) => c.tools.includes(tool.key));
  const prefix = locale === "en" ? "" : `/${locale}`;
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

        {/* 图号读出:图别(分类)+ 图号(路由) */}
        <div className="hidden shrink-0 flex-col items-end gap-1 font-mono text-[11px] text-fg-muted md:flex">
          {category && (
            <a
              href={`${prefix}/${CATEGORY_SLUGS[category.key]}`}
              className="uppercase tracking-[0.18em] transition-colors hover:text-accent-cyan"
            >
              {t(`categories.${category.key}`)}
            </a>
          )}
          <span className="text-accent-cyan/70">{tool.path}</span>
        </div>
      </div>

      <div className="scale-bar mt-4" aria-hidden="true" />
    </div>
  );
}
