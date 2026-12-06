import type { ComponentType } from "react";
import { useLocale, useTranslations } from "use-intl";
import { buildToolSchemas } from "../components/json-ld";
import { CATEGORY_SLUGS, TOOL_CATEGORIES, TOOLS } from "../libs/tools";

interface SchemaOptions {
  faqCount?: number;
  stepCount?: number;
  stepSuffix?: "Text" | "Desc";
  useToolDescription?: boolean;
}

export function toolRoute(
  key: string,
  Page: ComponentType,
  {
    faqCount = 3,
    stepCount = 3,
    stepSuffix = "Text",
    useToolDescription = false,
  }: SchemaOptions = {},
) {
  const tool = TOOLS.find((entry) => entry.key === key)!;
  const category = TOOL_CATEGORIES.find((entry) => entry.tools.includes(key))!;
  return function ToolRoute() {
    const locale = useLocale();
    const tools = useTranslations("tools");
    const details = useTranslations(tool.path.slice(1));
    const categories = useTranslations("categories");
    const faqItems = Array.from({ length: faqCount }, (_, index) => {
      const prefix = `descriptions.faq${index + 1}`;
      return details.has(`${prefix}Q`)
        ? [{ q: details(`${prefix}Q`), a: details(`${prefix}A`) }]
        : [];
    }).flat();
    const howToSteps = Array.from({ length: stepCount }, (_, index) => {
      const prefix = `descriptions.step${index + 1}`;
      const textKey = prefix + stepSuffix;
      return details.has(`${prefix}Title`)
        ? [
            {
              name: details(`${prefix}Title`),
              text: details.has(textKey) ? details(textKey) : "",
            },
          ]
        : [];
    }).flat();
    const schemas = buildToolSchemas({
      locale,
      name: tools(`${key}.title`),
      description:
        !useToolDescription && details.has("descriptions.aeoDefinition")
          ? details("descriptions.aeoDefinition")
          : tools(`${key}.description`),
      path: tool.path,
      categoryName: categories(`${category.key}.shortTitle`),
      categoryPath: `/${CATEGORY_SLUGS[category.key]}`,
      faqItems,
      howToSteps,
      sameAs: tool.sameAs,
    });
    return (
      <>
        {schemas.map((schema, index) => (
          <script
            key={index}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        <Page />
      </>
    );
  };
}
