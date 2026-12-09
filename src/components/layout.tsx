import { CSSProperties, ReactNode } from "react";
import Footer, { FooterPosition } from "./footer";
import Header, { HeaderPosition } from "./header";
import ToolMasthead from "./tool-masthead";
import { useTranslations } from "use-intl";

export default function Layout({
  children,
  masthead,
  headerPosition = "sticky",
  footerPosition = "none",
  className = "",
  style,
  bodyClassName = "",
  bodyStyle,
}: {
  children: ReactNode;
  masthead?: ReactNode;
  headerPosition?: HeaderPosition;
  footerPosition?: FooterPosition;
  className?: string;
  style?: CSSProperties;
  bodyClassName?: string;
  bodyStyle?: CSSProperties;
}) {
  const tc = useTranslations("common");

  return (
    <div
      className={`min-h-screen flex flex-col bg-bg-chassis text-fg-primary ${bodyClassName}`}
      style={bodyStyle}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-[3px] focus:border focus:border-signal-accent focus:bg-bg-plate focus:px-3.5 focus:py-2 focus:text-[0.875rem] focus:text-fg-primary focus:outline-none"
      >
        {tc("skipToMain")}
      </a>
      <Header position={headerPosition} />

      <main
        id="main-content"
        className={`flex-1 pb-8 ${className}`}
        style={style}
      >
        {masthead !== undefined ? masthead : <ToolMasthead />}
        {children}
      </main>

      <Footer position={footerPosition} />
    </div>
  );
}
