import { useTranslations } from "use-intl";
import Layout from "../../../components/layout";
import { CONTACT_EMAIL } from "../../../libs/site";

function tList(t: ReturnType<typeof useTranslations>, key: string): string[] {
  return t.raw(key) as string[];
}

export default function PrivacyPage() {
  const t = useTranslations("privacy");

  const navItems = [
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
    <Layout footerPosition="none">
      <div className="container mx-auto grid gap-6 px-4 py-7 lg:grid-cols-[minmax(12rem,17rem)_minmax(0,1fr)] lg:gap-12">
        <header className="self-start lg:sticky lg:top-20">
          <h1 className="text-2xl md:text-3xl font-bold text-fg-primary tracking-tight">
            {t("title")}
          </h1>
          <p className="mt-2 text-sm text-fg-muted">{t("lastUpdated")}</p>
          <nav className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border-default pt-3 lg:flex-col">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="text-sm py-1 text-fg-secondary hover:text-accent-cyan hover:border-accent-cyan/30 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </header>
      <article className="max-w-[72ch] space-y-6 break-words">
        <div id="privacy-statement" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("privacyStatementTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("privacyStatementP1")}</p>
            <p>{t("privacyStatementP2")}</p>
          </div>
        </div>

        <div id="info-collect" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("infoCollectTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("infoCollectP1")}</p>
            <ul className="list-disc list-outside ml-5 space-y-1.5">
              {tList(t, "infoCollectList1").map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <div className="flex items-start gap-2 border-l-2 border-accent-cyan bg-accent-cyan/5 rounded-r-lg p-3">
              <span className="text-sm text-fg-primary">{t("infoCollectP2")}</span>
            </div>
          </div>
        </div>

        <div id="info-use" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("infoUseTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("infoUseP1")}</p>
            <ul className="list-disc list-outside ml-5 space-y-1.5">
              {tList(t, "infoUseList1").map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <p>{t("infoUseP2")}</p>
          </div>
        </div>

        <div id="cookies" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("cookiesTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("cookiesP1")}</p>
            <ul className="list-disc list-outside ml-5 space-y-1.5">
              {tList(t, "cookiesList1").map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <p>{t("cookiesP2")}</p>
          </div>
        </div>

        <div id="hosting" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("hostingTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("hostingP1")}</p>
          </div>
        </div>

        <div id="third-party" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("thirdPartyTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("thirdPartyP2")}</p>
          </div>
        </div>

        <div id="data-security" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("dataSecurityTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("dataSecurityP2")}</p>
          </div>
        </div>

        <div id="your-rights" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("yourRightsTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("yourRightsP1")}</p>
            <ul className="list-disc list-outside ml-5 space-y-1.5">
              {tList(t, "yourRightsList1").map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <p>{t("yourRightsP2")}</p>
          </div>
        </div>

        <div id="data-retention" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("dataRetentionTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("dataRetentionP1")}</p>
          </div>
        </div>

        <div id="children" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("childrenTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("childrenP1")}</p>
          </div>
        </div>

        <div id="changes" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("changesTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("changesP1")}</p>
          </div>
        </div>

        <div id="links" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("linksTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("linksP1")}</p>
          </div>
        </div>

        <div id="contact" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("contactTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>
              {t.rich("contactP1", {
                email: () => (
                  <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                    {CONTACT_EMAIL}
                  </a>
                ),
              })}
            </p>
          </div>
        </div>

      </article>
      </div>
    </Layout>
  );
}
