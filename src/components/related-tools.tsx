import { useTranslations } from "use-intl";
import { ArrowUpRight } from "lucide-react";
import { PRODUCTS, PRODUCT_RELATIONS } from "../libs/products";
import { TOOLS, TOOL_RELATIONS } from "../libs/tools";

interface RelatedToolsProps {
  currentTool: string;
  compact?: boolean;
}

export default function RelatedTools({ currentTool, compact = false }: RelatedToolsProps) {
  const t = useTranslations("tools");
  const products = useTranslations("common.products");
  const product = PRODUCTS.find(({ key }) => key === PRODUCT_RELATIONS[currentTool]);
  const relatedKeys = TOOL_RELATIONS[currentTool];
  if (!relatedKeys || relatedKeys.length === 0) return null;

  const relatedTools = relatedKeys
    .map((key) => TOOLS.find((tool) => tool.key === key))
    .filter((tool): tool is (typeof TOOLS)[number] => tool !== undefined);

  if (relatedTools.length === 0) return null;

  const gridCols =
    relatedTools.length === 1
      ? "grid-cols-1"
      : relatedTools.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : relatedTools.length === 3
          ? "grid-cols-1 sm:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <>
      <section
        id="related-tools"
        className={`deferred-section ${compact ? "mt-5" : "mt-8 border-t border-border-grid pt-5"}`}
      >
        <h2 className="mb-3 text-[0.875rem] font-semibold text-fg-secondary">
          {t("relatedTools")}
        </h2>
        <div className={`machined-frame grid gap-px ${gridCols}`}>
          {relatedTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <a
                key={tool.key}
                href={tool.path}
                className="group flex items-center justify-between gap-2 border-l-2 border-l-transparent bg-bg-plate px-3.5 py-2.5 text-[0.875rem] font-medium text-fg-primary transition-[background-color,border-color] duration-100 hover:border-l-signal-accent hover:bg-bg-readout"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon size={14} className="shrink-0 text-fg-muted" aria-hidden="true" />
                  <span className="truncate">{t(`${tool.key}.shortTitle`)}</span>
                </span>
                <ArrowUpRight size={13} className="shrink-0 text-fg-muted" aria-hidden="true" />
              </a>
            );
          })}
        </div>
      </section>
      {product && (
        <section className="mt-5">
          <h2 className="mb-3 text-sm font-semibold text-fg-secondary">{products("next")}</h2>
          <a
            href={product.href}
            rel="noreferrer"
            target="_blank"
            className="machined-frame flex flex-wrap items-center justify-between gap-2 bg-bg-plate px-3.5 py-3 text-sm text-fg-secondary hover:bg-bg-readout"
          >
            <span>{products(currentTool)}</span>
            <span className="font-medium text-signal-accent">
              {products(`${product.key}.name`)} · {products(`${product.key}.label`)} ↗
            </span>
          </a>
        </section>
      )}
    </>
  );
}
