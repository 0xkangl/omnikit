import { useLocale, useTranslations } from "use-intl";
import { buildCategorySchema } from "../components/json-ld";
import {
  CATEGORY_SLUGS,
  TOOL_CATEGORIES,
  TOOLS,
  type ToolCategory,
} from "../libs/tools";
import { localizedSiteUrl } from "../libs/site";
import CategoryPage from "../components/category-page";

export function categoryRoute(categoryKey: ToolCategory, faqCount = 3) {
  return function CategoryRoute() {
    const locale = useLocale();
    const t = useTranslations("tools");
    const tc = useTranslations("categories");

    const categoryTools = TOOL_CATEGORIES.find((c) => c.key === categoryKey)!;
    const toolSchemas = categoryTools.tools.map((key) => ({
      name: t(`${key}.shortTitle`),
      url: localizedSiteUrl(
        locale,
        TOOLS.find((tool) => tool.key === key)!.path,
      ),
    }));

    const schemas = buildCategorySchema({
      locale,
      name: tc(`${categoryKey}.shortTitle`),
      description: tc(`${categoryKey}.description`),
      path: `/${CATEGORY_SLUGS[categoryKey]}`,
      tools: toolSchemas,
      faqItems: Array.from({ length: faqCount }, (_, index) => index + 1)
        .map((i) =>
          tc.has(`${categoryKey}.faq${i}Q`)
            ? {
                q: tc(`${categoryKey}.faq${i}Q`),
                a: tc(`${categoryKey}.faq${i}A`),
              }
            : null,
        )
        .filter(Boolean) as { q: string; a: string }[],
    });

    return (
      <>
        {schemas.map((s, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
          />
        ))}
        <CategoryPage categoryKey={categoryKey} />
      </>
    );
  };
}
