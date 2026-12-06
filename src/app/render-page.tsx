import { IntlProvider, type AbstractIntlMessages } from "use-intl";
import { PathProvider } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { resolvePage } from "./pages";

export interface PageState {
  path: string;
  locale: Locale;
  messages: AbstractIntlMessages;
}

export async function renderPage({ locale, path, messages }: PageState) {
  const Page = await resolvePage(path);
  if (!Page) return null;
  return (
    <IntlProvider locale={locale} messages={messages} timeZone="UTC">
      <PathProvider path={path}><Page /></PathProvider>
    </IntlProvider>
  );
}
