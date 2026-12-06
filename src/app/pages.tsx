import type { ComponentType } from "react";
import LocaleLayout from "../features/layout";

const loaders = import.meta.glob<{ default: ComponentType }>("../features/**/page.tsx");

export async function resolvePage(path: string): Promise<ComponentType | null> {
  const file =
    path === "/" ? "../features/page.tsx" : `../features${path}/page.tsx`;
  const load = loaders[file];
  if (!load) return null;
  const { default: Page } = await load();
  return function LocalizedPage() {
    return (
      <LocaleLayout>
        <Page />
      </LocaleLayout>
    );
  };
}
