import { useTranslations } from "use-intl";
import Layout from "../../../components/layout";
import { CONTACT_EMAIL } from "../../../libs/site";

function tList(t: ReturnType<typeof useTranslations>, key: string): string[] {
  return t.raw(key) as string[];
}

export default function PrivacyPage() {
  const t = useTranslations("privacy");

  const navItems = [
    { id: "storage-matrix", label: "Storage matrix" },
    { id: "privacy-statement", label: t("privacyStatementTitle") },
    { id: "info-collect", label: t("infoCollectTitle") },
    { id: "info-use", label: t("infoUseTitle") },
    { id: "cookies", label: t("cookiesTitle") },
    { id: "hosting", label: t("hostingTitle") },
    { id: "third-party", label: t("thirdPartyTitle") },
    { id: "data-security", label: t("dataSecurityTitle") },
    { id: "your-rights", label: t("yourRightsTitle") },
    { id: "data-retention", label: t("dataRetentionTitle") },
    { id: "children", label: t("childrenTitle") },
    { id: "changes", label: t("changesTitle") },
    { id: "links", label: t("linksTitle") },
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
              aria-current="page"
              className="rounded-[2px] bg-bg-plate px-3 py-1 text-[0.8125rem] font-semibold text-fg-primary bevel-cap"
            >
              Privacy
            </a>
            <a
              href="/tnc/terms"
              className="rounded-[2px] px-3 py-1 text-[0.8125rem] font-medium text-fg-secondary transition-colors duration-100 hover:text-fg-primary"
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

          <article className="bg-bg-readout px-5 py-6 break-words sm:px-8">
            <div className="max-w-[65ch] divide-y divide-border-grid">
              <section id="storage-matrix" className="scroll-mt-16 pb-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  Browser storage specification
                </h2>
                <div className="mt-3 overflow-x-auto border border-border-grid rounded-[3px]">
                  <table className="w-full border-collapse text-left text-[0.8125rem]">
                    <thead className="bg-bg-rail text-fg-secondary">
                      <tr className="border-b border-border-grid">
                        <th className="px-3 py-2 font-semibold">Data / key</th>
                        <th className="px-3 py-2 font-semibold">Location</th>
                        <th className="px-3 py-2 font-semibold">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-grid text-fg-secondary">
                      <tr>
                        <td className="px-3 py-2 text-fg-primary font-medium">
                          Tool inputs &amp; files
                        </td>
                        <td className="px-3 py-2">Browser RAM only</td>
                        <td className="px-3 py-2">Processed locally; never transmitted</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-mono text-fg-primary">okrun:th</td>
                        <td className="px-3 py-2">First-party cookie</td>
                        <td className="px-3 py-2">Light / dark theme preference</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-mono text-fg-primary">okrun:*</td>
                        <td className="px-3 py-2 font-mono">localStorage</td>
                        <td className="px-3 py-2">Recent tools and layout preferences</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="privacy-statement" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("privacyStatementTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("privacyStatementP1")}</p>
                  <p>{t("privacyStatementP2")}</p>
                </div>
              </section>

              <section id="info-collect" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("infoCollectTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("infoCollectP1")}</p>
                  <ul className="ml-5 list-disc space-y-1.5">
                    {tList(t, "infoCollectList1").map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p className="border-l-2 border-signal-accent pl-3.5 text-fg-primary">
                    {t("infoCollectP2")}
                  </p>
                </div>
              </section>

              <section id="info-use" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("infoUseTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("infoUseP1")}</p>
                  <ul className="ml-5 list-disc space-y-1.5">
                    {tList(t, "infoUseList1").map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p>{t("infoUseP2")}</p>
                </div>
              </section>

              <section id="cookies" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("cookiesTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("cookiesP1")}</p>
                  <ul className="ml-5 list-disc space-y-1.5">
                    {tList(t, "cookiesList1").map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p>{t("cookiesP2")}</p>
                </div>
              </section>

              <section id="hosting" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("hostingTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("hostingP1")}</p>
                </div>
              </section>

              <section id="third-party" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("thirdPartyTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("thirdPartyP2")}</p>
                </div>
              </section>

              <section id="data-security" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("dataSecurityTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("dataSecurityP2")}</p>
                </div>
              </section>

              <section id="your-rights" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("yourRightsTitle")}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("yourRightsP1")}</p>
                  <ul className="ml-5 list-disc space-y-1.5">
                    {tList(t, "yourRightsList1").map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  <p>{t("yourRightsP2")}</p>
                </div>
              </section>

              <section id="data-retention" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("dataRetentionTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("dataRetentionP1")}</p>
                </div>
              </section>

              <section id="children" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("childrenTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("childrenP1")}</p>
                </div>
              </section>

              <section id="changes" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("changesTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("changesP1")}</p>
                </div>
              </section>

              <section id="links" className="scroll-mt-16 py-6">
                <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
                  {t("linksTitle")}
                </h2>
                <div className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
                  <p>{t("linksP1")}</p>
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
