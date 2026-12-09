import { useTranslations } from "use-intl";

export interface FoldPlaceholderProps {
  hiddenCount: number;
  expanded: boolean;
  onClick: () => void;
}

export function FoldPlaceholder({
  hiddenCount,
  expanded,
  onClick,
}: FoldPlaceholderProps) {
  const t = useTranslations("diff");
  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-label={
        expanded
          ? t("fold.ariaCollapse", { count: hiddenCount })
          : t("fold.ariaExpand", { count: hiddenCount })
      }
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className="flex h-6 w-full cursor-pointer items-center justify-center gap-3 border-y border-border-grid bg-bg-rail font-mono text-[0.8125rem] leading-5 text-fg-secondary transition-[background-color,color] duration-100 hover:bg-bg-plate hover:text-fg-primary focus:outline-none"
    >
      <span>{t("fold.hiddenLines", { count: hiddenCount })}</span>
      <span className="rounded-[2px] border border-border-control bg-bg-plate px-2 py-0.5 font-sans text-[0.8125rem] font-medium leading-none text-fg-primary">
        {expanded ? t("fold.collapse") : t("fold.expand")}
      </span>
    </div>
  );
}
