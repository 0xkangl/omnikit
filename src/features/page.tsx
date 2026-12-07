import { useTranslations } from "use-intl";
import { buildToolSchemas } from "../components/json-ld";
import { SITE_URL } from "../libs/site";
import HomeClient from "./home-page";

export default function HomeRoute() {
  const t = useTranslations("home");

  const schemas = buildToolSchemas({
    name: "OmniKit",
    description: t("metaDescription"),
    path: "/",
  });

  schemas.push({
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: SITE_URL,
    mainEntity: {
      "@type": "WebApplication",
      name: "OmniKit",
      url: SITE_URL,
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
