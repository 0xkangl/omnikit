import { NotFound } from "../features/not-found";
import { useLayoutEffect, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { DEFAULT_LOCALE, namespacesForPath } from "@/i18n/messages";
import { pages } from "./manifest";
import { renderPage, type PageState } from "./render-page";
import "./globals.css";

async function loadDevState(): Promise<PageState | null> {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  if (!pages.some(page => page.path === path)) return null;
  const entries = await Promise.all(namespacesForPath(path).map(async name => {
    const response = await fetch(`/locales/${DEFAULT_LOCALE}/${name}.json`);
    if (!response.ok) throw new Error(`Unable to load ${response.url}`);
    return [name, await response.json()];
  }));
  return { path, messages: Object.fromEntries(entries) };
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
    const response = await fetch(`/locales/${DEFAULT_LOCALE}/common.json`);
    if (!response.ok) throw new Error(`Unable to load ${response.url}`);
    createRoot(root).render(<NotFound common={await response.json()} />);
    return;
  }
  const content = await renderPage(state);
  const interactive = <Interactive>{content ?? <h1>404</h1>}</Interactive>;
  if (embedded) hydrateRoot(root, interactive);
  else createRoot(root).render(interactive);
}

void start().catch(error => {
  document.getElementById("root")!.inert = false;
  console.error(error);
});
