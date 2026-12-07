type CommonMessages = { nav: { brand: string }; notFound: { title: string; findTool: string } };

export function NotFound({ common }: { common: CommonMessages }) {
  return (
    <main className="container mx-auto px-4 py-12 text-fg-primary">
      <a href="/" className="font-display text-xl font-semibold">{common.nav.brand}</a>
      <div className="mt-8 border-t border-border-default pt-8">
        <p className="font-mono text-sm text-fg-muted">404</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">{common.notFound.title}</h1>
        <a href="/" className="mt-5 inline-block text-accent-cyan underline underline-offset-4">{common.notFound.findTool}</a>
      </div>
    </main>
  );
}
