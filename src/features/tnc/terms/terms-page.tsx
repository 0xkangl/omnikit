import { useTranslations } from "use-intl";
import Layout from "../../../components/layout";
import { CONTACT_EMAIL } from "../../../libs/site";

function tList(t: ReturnType<typeof useTranslations>, key: string): string[] {
  return t.raw(key) as string[];
}

export default function TermsPage() {
  const t = useTranslations("terms");

  const navItems = [
    { id: "overview", label: t("overviewTitle") },
    { id: "acceptance", label: t("acceptanceTitle") },
    { id: "services", label: t("servicesTitle") },
    { id: "conduct", label: t("conductTitle") },
    { id: "ip", label: t("ipTitle") },
    { id: "disclaimer", label: t("disclaimerTitle") },
    { id: "changes", label: t("changesTitle") },
    { id: "contact", label: t("contactTitle") },
  ];

  return (
    <Layout masthead={null}>
      <div className="mx-auto max-w-7xl px-4 pt-5 pb-8">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[1.5rem] font-semibold tracking-[-0.025em] text-fg-primary">
              {t("title")}
            </h1>
            <p className="mt-0.5 font-mono text-[0.8125rem] text-fg-muted">
              {t("lastUpdated")}
            </p>
          </div>
          <nav
            aria-label="Legal documents"
            className="inline-flex items-center gap-0.5 rounded-[3px] border border-border-grid bg-bg-rail p-0.5"
          >
            <a
              href="/tnc/privacy"
              className="rounded-[2px] px-3 py-1 text-[0.8125rem] font-medium text-fg-secondary transition-colors duration-100 hover:text-fg-primary"
            >
              Privacy
            </a>
            <a
              href="/tnc/terms"
              aria-current="page"
              className="rounded-[2px] bg-bg-plate px-3 py-1 text-[0.8125rem] font-semibold text-fg-primary bevel-cap"
            >
              Terms
            </a>
          </nav>
        </header>

        <div className="machined-frame grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-[14rem_minmax(0,1fr)]">
          <aside className="bg-bg-rail p-3">
            <nav
              aria-label="Sections"
              className="flex flex-wrap gap-1 lg:sticky lg:top-16 lg:flex-col"
            >
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="border-l-2 border-l-transparent px-2.5 py-1.5 text-[0.8125rem] font-medium text-fg-secondary transition-[background-color,border-color,color] duration-100 hover:border-l-signal-accent hover:bg-bg-readout hover:text-fg-primary"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </aside>

          <article className="bg-bg-readout px-5 py-6 sm:px-8">
            <div className="max-w-[65ch] divide-y divide-border-grid">
              <section id="overview" className="scroll-mt-16 pb-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("overviewTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("overviewP1")}</p>
                  <p>{t("overviewP2")}</p>
                </div>
              </section>

              <section id="acceptance" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("acceptanceTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("acceptanceP1")}</p>
                  <p>{t("acceptanceP2")}</p>
                </div>
              </section>

              <section id="services" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("servicesTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("servicesP1")}</p>
                  <ul className="ml-5 list-disc space-y-1.5">
                    {tList(t, "servicesList1").map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p>{t("servicesP2")}</p>
                </div>
              </section>

              <section id="conduct" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("conductTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("conductP1")}</p>
                  <ul className="ml-5 list-disc space-y-1.5">
                    {tList(t, "conductList1").map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p>{t("conductP2")}</p>
                </div>
              </section>

              <section id="ip" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("ipTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("ipP1")}</p>
                  <p>{t("ipP2")}</p>
                </div>
              </section>

              <section id="disclaimer" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("disclaimerTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("disclaimerP1")}</p>
                  <p>{t("disclaimerP2")}</p>
                  <p>{t("disclaimerP3")}</p>
                </div>
              </section>

              <section id="changes" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("changesTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("changesP1")}</p>
                </div>
              </section>

              <section id="contact" className="scroll-mt-16 pt-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("contactTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>
                    {t.rich("contactP1", {
                      email: () => (
                        <a
                          href={`mailto:${CONTACT_EMAIL}`}
                          className="font-mono text-signal-accent underline underline-offset-2"
                        >
                          {CONTACT_EMAIL}
                        </a>
                      ),
                    })}
                  </p>
                </div>
              </section>
            </div>
          </article>
        </div>
      </div>
    </Layout>
  );
}
