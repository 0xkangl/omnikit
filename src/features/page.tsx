import { useLocale, useTranslations } from "use-intl";
import { buildToolSchemas } from "../components/json-ld";
import { localizedSiteUrl } from "../libs/site";
import HomeClient from "./home-page";

const PATH = "";

export default function HomeRoute() {
  const locale = useLocale();
  const t = useTranslations("home");

  const schemas = buildToolSchemas({
    locale,
    name: "OmniKit",
    description: t("metaDescription"),
    path: "/",
    faqItems: [1, 2, 3, 4].map((i) => ({
      q: t(`faq${i}Q`),
      a: t(`faq${i}A`),
    })),
  });

  schemas.push({
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: localizedSiteUrl(locale, PATH),
    mainEntity: {
      "@type": "WebApplication",
      name: "OmniKit",
      url: localizedSiteUrl(locale, PATH),
      description: t("metaDescription"),
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  });

  return (
    <>
      {schemas.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <HomeClient />
    </>
  );
}
