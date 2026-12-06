import { useLayoutEffect, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { namespacesForPath } from "@/i18n/messages";
import { pages } from "./manifest";
import { parsePath } from "@/i18n/routing";
import { renderPage, type PageState } from "./render-page";
import "./globals.css";

async function loadDevState(): Promise<PageState | null> {
  const { locale, path } = parsePath(location.pathname);
  if (!pages.some(page => page.path === path)) return null;
  const entries = await Promise.all(namespacesForPath(path).map(async name => {
    const response = await fetch(`/locales/${locale}/${name}.json`);
    if (!response.ok) throw new Error(`Unable to load ${response.url}`);
    return [name, await response.json()];
  }));
  return { locale, path, messages: Object.fromEntries(entries) };
}

function Interactive({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    document.getElementById("root")!.inert = false;
  }, []);
  return children;
}

async function start() {
  const root = document.getElementById("root")!;
  const embedded = document.getElementById("page-state");
  const state: PageState | null = embedded ? JSON.parse(embedded.textContent!) : await loadDevState();
  if (!state) {
    root.inert = false;
    createRoot(root).render(<main><h1>Page not found</h1><a href="/">OmniKit</a></main>);
    return;
  }
  document.documentElement.lang = state.locale;
  const content = await renderPage(state);
  const interactive = <Interactive>{content ?? <h1>404</h1>}</Interactive>;
  if (embedded) hydrateRoot(root, interactive);
  else createRoot(root).render(interactive);
}

void start().catch(error => {
  document.getElementById("root")!.inert = false;
  console.error(error);
});
