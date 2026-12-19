import BrandMark from "../components/brand-mark";
import { CONTACT_EMAIL, COPYRIGHT_URL } from "../libs/site";

type CommonMessages = {
  nav: { brand: string };
  notFound: { title: string; findTool: string; description?: string };
  footer?: { terms: string; privacy: string };
};

const QUICK_LAUNCH = [
  { path: "/json", title: "JSON Formatter", sample: '{"id":7}' },
  { path: "/base64", title: "Base64", sample: "hi → aGk=" },
  { path: "/password", title: "Password Generator", sample: "••••••••••" },
  { path: "/jwt", title: "JWT Debugger", sample: "eyJ… . … . …" },
  { path: "/diff", title: "Text Diff", sample: "− old  + new" },
  { path: "/uuid", title: "UUID Generator", sample: "019…-7…" },
] as const;

export function NotFound({ common }: { common: CommonMessages }) {
  return (
    <div className="min-h-screen flex flex-col bg-bg-chassis text-fg-primary">
      <nav
        aria-label="Main navigation"
        className="border-b border-border-grid bg-bg-plate"
      >
        <div className="mx-auto flex min-h-[2.75rem] max-w-7xl items-stretch justify-between">
          <a
            href="/"
            className="flex items-center gap-2 border-r border-border-grid px-4 text-[0.9375rem] font-bold tracking-[-0.03em] text-fg-primary"
          >
            <BrandMark size={18} className="shrink-0" />
            {common.nav.brand}
          </a>
        </div>
      </nav>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-12">
        <p className="font-mono text-[0.8125rem] font-semibold text-signal-accent">
          HTTP 404 · Route not found
        </p>
        <h1 className="mt-1.5 text-[1.75rem] font-semibold tracking-[-0.03em] text-fg-primary">
          {common.notFound.title}
        </h1>
        <p className="mt-1.5 text-[0.9375rem] text-fg-secondary">
          {common.notFound.description ??
            "This URL does not exist or has been retired. Jump directly into a utility below."}
        </p>

        <div className="machined-frame mt-6 grid grid-cols-1 gap-px bg-border-grid sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LAUNCH.map((item) => (
            <a
              key={item.path}
              href={item.path}
              className="flex flex-col justify-between gap-1 border-l-2 border-l-transparent bg-bg-plate px-3.5 py-3 transition-[background-color,border-color] duration-100 hover:border-l-signal-accent hover:bg-bg-readout"
            >
              <span className="text-[0.875rem] font-semibold text-fg-primary">
                {item.title}
              </span>
              <code className="font-mono text-[0.8125rem] text-fg-muted">
                {item.sample}
              </code>
            </a>
          ))}
        </div>

        <div className="mt-5">
          <a
            href="/"
            className="inline-flex min-h-[2.25rem] items-center rounded-[3px] border border-cta-bg bg-cta-bg px-4 py-1.5 text-[0.875rem] font-medium text-cta-fg transition-opacity duration-100 hover:opacity-90"
          >
            {common.notFound.findTool} →
          </a>
        </div>
      </main>

      <footer className="border-t border-border-grid bg-bg-plate">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3 text-[0.8125rem] text-fg-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()}{" "}
            <a
              href={COPYRIGHT_URL}
              className="no-underline transition-colors duration-100 hover:text-signal-accent"
            >
              0xkangl
            </a>
          </p>
          <div className="flex items-center gap-4">
            <a
              href="/tnc/terms"
              className="no-underline transition-colors duration-100 hover:text-signal-accent"
            >
              {common.footer?.terms ?? "Terms"}
            </a>
            <a
              href="/tnc/privacy"
              className="no-underline transition-colors duration-100 hover:text-signal-accent"
            >
              {common.footer?.privacy ?? "Privacy"}
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-mono no-underline transition-colors duration-100 hover:text-signal-accent"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
