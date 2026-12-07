import type { ComponentType } from "react";
import { useTranslations } from "use-intl";
import { buildToolSchemas } from "../components/json-ld";
import { TOOLS } from "../libs/tools";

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
  return function ToolRoute() {
    const tools = useTranslations("tools");
    const details = useTranslations(tool.path.slice(1));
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
      name: tools(`${key}.title`),
      description:
        !useToolDescription && details.has("descriptions.aeoDefinition")
          ? details("descriptions.aeoDefinition")
          : tools(`${key}.description`),
      path: tool.path,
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
