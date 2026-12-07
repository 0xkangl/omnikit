import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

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
