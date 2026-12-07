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
    { id: "advertising", label: t("advertisingTitle") },
    { id: "disclaimer", label: t("disclaimerTitle") },
    { id: "changes", label: t("changesTitle") },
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
      <article className="max-w-[72ch] space-y-6">
        <div id="overview" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("overviewTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("overviewP1")}</p>
            <p>{t("overviewP2")}</p>
          </div>
        </div>

        <div id="acceptance" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("acceptanceTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("acceptanceP1")}</p>
            <p>{t("acceptanceP2")}</p>
          </div>
        </div>

        <div id="services" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("servicesTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("servicesP1")}</p>
            <ul className="list-disc list-outside ml-5 space-y-1.5">
              {tList(t, "servicesList1").map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <p>{t("servicesP2")}</p>
          </div>
        </div>

        <div id="conduct" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("conductTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("conductP1")}</p>
            <ul className="list-disc list-outside ml-5 space-y-1.5">
              {tList(t, "conductList1").map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <p>{t("conductP2")}</p>
          </div>
        </div>

        <div id="ip" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("ipTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("ipP1")}</p>
            <p>{t("ipP2")}</p>
          </div>
        </div>

        <div id="advertising" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("advertisingTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("advertisingP1")}</p>
            <p>{t("advertisingP2")}</p>
            <p>{t("advertisingP3")}</p>
          </div>
        </div>

        <div id="disclaimer" className="scroll-mt-20">
          <div className="border-l-2 border-accent-cyan pl-3 mb-3">
            <h2 className="text-lg font-semibold text-fg-primary">{t("disclaimerTitle")}</h2>
          </div>
          <div className="text-fg-secondary leading-relaxed space-y-3">
            <p>{t("disclaimerP1")}</p>
            <p>{t("disclaimerP2")}</p>
            <p>{t("disclaimerP3")}</p>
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
