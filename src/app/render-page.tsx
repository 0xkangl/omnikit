import { IntlProvider, type AbstractIntlMessages } from "use-intl";
import { PathProvider } from "@/i18n/navigation";
import { DEFAULT_LOCALE } from "@/i18n/messages";
import { resolvePage } from "./pages";

export interface PageState {
  path: string;
  messages: AbstractIntlMessages;
}

export async function renderPage({ path, messages }: PageState) {
  const Page = await resolvePage(path);
  if (!Page) return null;
  return (
    <IntlProvider locale={DEFAULT_LOCALE} messages={messages} timeZone="UTC">
      <PathProvider path={path}><Page /></PathProvider>
    </IntlProvider>
  );
}
