import {
  createContext,
  useContext,
  type AnchorHTMLAttributes,
  type ReactNode,
} from "react";
import { useLocale } from "use-intl";
import { localizedPath } from "./routing";

const PathContext = createContext("/");

export function PathProvider({
  path,
  children,
}: {
  path: string;
  children: ReactNode;
}) {
  return <PathContext.Provider value={path}>{children}</PathContext.Provider>;
}

export function usePathname() {
  return useContext(PathContext);
}

export function Link({
  href,
  locale,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  locale?: string;
}) {
  const current = useLocale();
  return <a {...props} href={localizedPath(locale ?? current, href)} />;
}

export function useRouter() {
  const locale = useLocale();
  return {
    push(path: string) {
      window.location.assign(localizedPath(locale, path));
    },
    replace(path: string, options?: { locale?: string }) {
      window.location.replace(localizedPath(options?.locale ?? locale, path));
    },
  };
}
