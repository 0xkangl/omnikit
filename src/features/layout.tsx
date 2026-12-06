import type { ReactNode } from "react";
import { buildOrganizationSchema, WebsiteJsonLd } from "../components/json-ld";
import { Providers } from "../app/providers";

export default function LocaleLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <WebsiteJsonLd />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationSchema()) }}
      />
      {children}
    </Providers>
  );
}
