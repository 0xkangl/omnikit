import { type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Accordion } from "./ui/accordion";
import { renderLinkedText } from "../utils/linked-text";

export type DescriptionSectionProps = {
  namespace: string;
  faqCount?: number;
  howToStepCount?: number;
  extraSections?: ReactNode;
  showWhatIs?: boolean;
  showUseCases?: boolean;
  showHowTo?: boolean;
  showFaq?: boolean;
};

export default function DescriptionSection({
  namespace,
  faqCount = 3,
  howToStepCount = 3,
  extraSections,
  showWhatIs = true,
  showUseCases = true,
  showHowTo = true,
  showFaq = true,
}: DescriptionSectionProps) {
  const t = useTranslations(namespace);
  const tc = useTranslations("common");
  const ns = "descriptions";

  const hasAeoDefinition = t.has(`${ns}.aeoDefinition`);
  const hasWhatIsMulti = t.has(`${ns}.whatIsP1`);
  const hasWhatIsSingle = t.has(`${ns}.whatIs`);
  const hasUseCasesMulti = t.has(`${ns}.useCasesDesc1`);
  const hasUseCasesPlain = t.has(`${ns}.useCasesP1`);
  const hasFaq = showFaq && t.has(`${ns}.faq1Q`);

  const steps: { title: string; text: string }[] = [];
  if (showHowTo) {
    for (let i = 1; i <= howToStepCount; i++) {
      if (t.has(`${ns}.step${i}Title`)) {
        const textKey = t.has(`${ns}.step${i}Text`)
          ? `${ns}.step${i}Text`
          : t.has(`${ns}.step${i}Desc`)
            ? `${ns}.step${i}Desc`
            : null;
        steps.push({
          title: t(`${ns}.step${i}Title`),
          text: textKey ? t(textKey) : "",
        });
      }
    }
  }

  const faqItems = [];
  if (hasFaq) {
    for (let i = 1; i <= faqCount; i++) {
      if (t.has(`${ns}.faq${i}Q`)) {
        faqItems.push({
          title: t(`${ns}.faq${i}Q`),
          content: <p>{t(`${ns}.faq${i}A`)}</p>,
        });
      }
    }
  }

  if (
    !hasAeoDefinition &&
    !hasWhatIsMulti &&
    !hasWhatIsSingle &&
    !hasUseCasesMulti &&
    !hasUseCasesPlain &&
    steps.length === 0 &&
    !extraSections &&
    faqItems.length === 0
  ) {
    return null;
  }

  return (
    <section
      id="description"
      className="deferred-section mt-8 border-t border-border-grid pt-6"
    >
      <div className="space-y-6">
        {hasAeoDefinition && (
          <p className="border-l-2 border-signal-accent pl-3.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
            {t(`${ns}.aeoDefinition`)}
          </p>
        )}

        {showWhatIs && hasWhatIsMulti && (
          <div>
            {t.has(`${ns}.whatIsTitle`) && (
              <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                {t(`${ns}.whatIsTitle`)}
              </h2>
            )}
            <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
              {[1, 2, 3, 4, 5].map(
                (i) =>
                  t.has(`${ns}.whatIsP${i}`) && (
                    <p key={i}>{renderLinkedText(t(`${ns}.whatIsP${i}`))}</p>
                  ),
              )}
            </div>
          </div>
        )}

        {showWhatIs && !hasWhatIsMulti && hasWhatIsSingle && (
          <div>
            {t.has(`${ns}.whatIsTitle`) && (
              <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                {t(`${ns}.whatIsTitle`)}
              </h2>
            )}
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
              {renderLinkedText(t(`${ns}.whatIs`))}
            </p>
          </div>
        )}

        {showUseCases && hasUseCasesMulti && (
          <div>
            {t.has(`${ns}.useCasesTitle`) && (
              <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                {t(`${ns}.useCasesTitle`)}
              </h2>
            )}
            <div className="mt-2 space-y-3 text-[0.9375rem] leading-relaxed text-fg-secondary">
              {[1, 2, 3, 4, 5].map(
                (i) =>
                  t.has(`${ns}.useCasesP${i}`) && (
                    <div key={i}>
                      <p className="font-medium text-fg-primary">{t(`${ns}.useCasesDesc${i}`)}</p>
                      <p className="mt-0.5">{renderLinkedText(t(`${ns}.useCasesP${i}`))}</p>
                    </div>
                  ),
              )}
            </div>
          </div>
        )}

        {showUseCases && !hasUseCasesMulti && hasUseCasesPlain && (
          <div>
            {t.has(`${ns}.useCasesTitle`) && (
              <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                {t(`${ns}.useCasesTitle`)}
              </h2>
            )}
            <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
              {[1, 2, 3, 4, 5].map(
                (i) =>
                  t.has(`${ns}.useCasesP${i}`) && (
                    <p key={i}>{renderLinkedText(t(`${ns}.useCasesP${i}`))}</p>
                  ),
              )}
            </div>
          </div>
        )}

        {steps.length > 0 && (
          <div>
            {t.has(`${ns}.stepsTitle`) && (
              <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                {t(`${ns}.stepsTitle`)}
              </h2>
            )}
            <ol className="mt-2.5 space-y-2.5">
              {steps.map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-border-grid bg-bg-plate font-mono text-[0.8125rem] font-semibold text-fg-primary">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[0.9375rem] font-medium text-fg-primary">{step.title}</p>
                    {step.text && (
                      <p className="mt-0.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                        {step.text}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {extraSections}

        {faqItems.length > 0 && (
          <div className="pt-2">
            <h2 className="mb-3 text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
              {tc("descriptions.faqTitle")}
            </h2>
            <Accordion items={faqItems} />
          </div>
        )}
      </div>
    </section>
  );
}
