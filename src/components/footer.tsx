import { ProductFooter } from "./products";
import { useTranslations } from "use-intl";
import { usePathname } from "../i18n/navigation";
import { TOOL_PATHS } from "../libs/tools";
import { CONTACT_EMAIL, COPYRIGHT_URL } from "../libs/site";

export type FooterPosition = "none" | "compact" | "hidden";

export default function Footer({
  position = "none",
}: {
  position?: FooterPosition;
}) {
  const t = useTranslations("common");
  const isTool = TOOL_PATHS.has(usePathname());

  if (position === "hidden") return null;

  return (
    <footer className={isTool ? "bg-bg-plate" : "border-t border-border-grid bg-bg-plate"}>
      {position !== "compact" && <ProductFooter />}
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3 text-[0.8125rem] text-fg-muted sm:flex-row">
        <p>
          ©{" "}
          {t.rich("footer.copyright", {
            year: new Date().getFullYear(),
            owner: (chunks) => (
              <a
                href={COPYRIGHT_URL}
                className="no-underline transition-colors duration-100 hover:text-signal-accent"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
        <nav
          aria-label="Legal and contact"
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href="/tnc/terms"
            className="no-underline transition-colors duration-100 hover:text-signal-accent"
          >
            {t("footer.terms")}
          </a>
          <a
            href="/tnc/privacy"
            className="no-underline transition-colors duration-100 hover:text-signal-accent"
          >
            {t("footer.privacy")}
          </a>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-mono no-underline transition-colors duration-100 hover:text-signal-accent"
          >
            {CONTACT_EMAIL}
          </a>
        </nav>
      </div>
    </footer>
  );
}
