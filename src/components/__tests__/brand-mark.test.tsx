// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, describe, expect, it } from "vitest";
import common from "../../../public/locales/en/common.json";
import home from "../../../public/locales/en/home.json";
import tools from "../../../public/locales/en/tools.json";
import { NotFound } from "../../features/not-found";
import { PathProvider } from "../../i18n/navigation";
import BrandMarkDefault, { BrandMark } from "../brand-mark";
import Header from "../header";

const PUBLIC_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../public",
);

const LEGACY_NEON_RE = /#(?:06d6a0|8b5cf6)/i;
const BLUR_FILTER_RE = /feGaussianBlur/i;
const VERMILION_HEX_RE = /#(?:c93b17|ff7340)/i;
const SIGNAL_ACCENT_RE = /var\(--signal-accent\)|signal-accent/i;
const SVG_PRIMITIVE_SELECTOR =
  "path, circle, rect, line, polygon, polyline, ellipse";
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function parseSvgDocument(source: string): SVGSVGElement {
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  expect(doc.querySelector("parsererror")).toBeNull();
  const root = doc.documentElement;
  expect(root.tagName.toLowerCase()).toBe("svg");
  return root as unknown as SVGSVGElement;
}

function parseSquareViewBox(viewBox: string | null): {
  width: number;
  height: number;
} {
  expect(viewBox).toBeTruthy();
  const parts = viewBox!.trim().split(/[\s,]+/).map(Number);
  expect(parts).toHaveLength(4);
  for (const part of parts) {
    expect(Number.isFinite(part)).toBe(true);
  }
  const [, , width, height] = parts;
  return { width, height };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("BrandMark component", () => {
  it("exports named BrandMark and default export with default 18px decorative SVG contract", () => {
    expect(typeof BrandMark).toBe("function");
    expect(typeof BrandMarkDefault).toBe("function");

    const { container } = render(<BrandMark />);
    const svg = container.querySelector("svg");

    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg).toHaveAttribute("viewBox", "0 0 32 32");
    expect(svg).toHaveAttribute("width", "18");
    expect(svg).toHaveAttribute("height", "18");

    cleanup();

    const defaultResult = render(<BrandMarkDefault />);
    const defaultSvg = defaultResult.container.querySelector("svg");

    expect(defaultSvg).not.toBeNull();
    expect(defaultSvg).toHaveAttribute("aria-hidden", "true");
    expect(defaultSvg).toHaveAttribute("focusable", "false");
    expect(defaultSvg).toHaveAttribute("viewBox", "0 0 32 32");
    expect(defaultSvg).toHaveAttribute("width", "18");
    expect(defaultSvg).toHaveAttribute("height", "18");
  });

  it("accepts custom size and className props", () => {
    const { container } = render(
      <BrandMark size={32} className="shrink-0 custom-brand-mark" />,
    );
    const svg = container.querySelector("svg");

    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("width", "32");
    expect(svg).toHaveAttribute("height", "32");
    expect(svg).toHaveAttribute("viewBox", "0 0 32 32");
    expect(svg).toHaveClass("shrink-0", "custom-brand-mark");
  });

  it("renders geometric primitives with signal-accent datum and without blur filters or legacy neon colors", () => {
    const { container } = render(<BrandMark />);
    const svg = container.querySelector("svg");

    expect(svg).not.toBeNull();
    expect(svg!.querySelectorAll(SVG_PRIMITIVE_SELECTOR).length).toBeGreaterThan(
      0,
    );
    expect(svg!.querySelector("filter")).toBeNull();
    expect(svg!.querySelector("feGaussianBlur")).toBeNull();

    const markup = svg!.outerHTML;
    expect(markup).not.toMatch(BLUR_FILTER_RE);
    expect(markup).not.toMatch(LEGACY_NEON_RE);
    expect(markup).toMatch(SIGNAL_ACCENT_RE);
  });
});

describe("in-app brand link integration", () => {
  it("renders an aria-hidden SVG brand mark inside Header brand link while preserving accessible name", () => {
    render(
      <IntlProvider locale="en" messages={{ common, home, tools }}>
        <PathProvider path="/json">
          <Header />
        </PathProvider>
      </IntlProvider>,
    );

    const nav = within(screen.getByRole("navigation"));
    const brandLink = nav.getByRole("link", { name: common.nav.brand });

    expect(brandLink).toHaveAttribute("href", "/");
    expect(brandLink).toHaveAccessibleName(common.nav.brand);

    const mark = brandLink.querySelector("svg");
    expect(mark).not.toBeNull();
    expect(mark).toHaveAttribute("aria-hidden", "true");
    // 确认已替换旧版装饰性 <span> 方块。
    expect(brandLink.querySelector('span[aria-hidden="true"]')).toBeNull();
  });

  it("offers product navigation and the original copyright link on the 404 page", () => {
    render(<NotFound common={common} />);
    const nav = screen.getByRole("navigation", {
      name: common.nav.mainNavigation,
    });
    const trigger = within(nav).getByRole("button", { name: /products/i });
    const menu = document.getElementById(
      trigger.getAttribute("popovertarget") ?? "",
    );
    expect(menu).toHaveAttribute("popover");
    const footer = within(screen.getByRole("contentinfo"));
    const products = footer.getByRole("navigation", {
      name: common.products.heading,
    });
    for (const group of [menu!, products]) {
      expect(group.querySelector('[aria-current="true"]')).toHaveTextContent(
        "Developer Tools",
      );
      expect(
        Array.from(group.querySelectorAll('a[href^="https://"]'), (a) =>
          a.getAttribute("href"),
        ),
      ).toEqual([
        "https://sqlite.omnikit.run/",
        "https://preflight.omnikit.run/",
        "https://tabstation.omnikit.run/",
      ]);
    }
    expect(footer.getByRole("link", { name: "0xkangl" })).toHaveAttribute(
      "href",
      "https://0xkangl.com",
    );
  });

  it("renders an aria-hidden SVG brand mark inside NotFound brand link while preserving accessible name", () => {
    render(<NotFound common={common} />);

    const nav = within(
      screen.getByRole("navigation", { name: common.nav.mainNavigation }),
    );
    const brandLink = nav.getByRole("link", { name: common.nav.brand });

    expect(brandLink).toHaveAttribute("href", "/");
    expect(brandLink).toHaveAccessibleName(common.nav.brand);

    const mark = brandLink.querySelector("svg");
    expect(mark).not.toBeNull();
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(brandLink.querySelector('span[aria-hidden="true"]')).toBeNull();
  });
});

describe("brand static assets", () => {
  it("public/favicon.svg is a valid square SVG with vermilion datum accent, dark mode support, and no legacy neon or blur", () => {
    const svgPath = resolve(PUBLIC_DIR, "favicon.svg");
    expect(existsSync(svgPath)).toBe(true);

    const source = readFileSync(svgPath, "utf8");
    const svg = parseSvgDocument(source);

    expect(svg.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");

    const { width, height } = parseSquareViewBox(svg.getAttribute("viewBox"));
    expect(width).toBeGreaterThan(0);
    expect(width).toBe(height);

    expect(source).not.toMatch(LEGACY_NEON_RE);
    expect(source).not.toMatch(BLUR_FILTER_RE);
    expect(source).toMatch(VERMILION_HEX_RE);
    expect(source).toMatch(/prefers-color-scheme\s*:\s*dark/i);
  });

  it("public/og-image.svg is a valid 1200x630 SVG with OmniKit branding, vermilion datum accent, and no legacy neon or blur", () => {
    const svgPath = resolve(PUBLIC_DIR, "og-image.svg");
    expect(existsSync(svgPath)).toBe(true);

    const source = readFileSync(svgPath, "utf8");
    const svg = parseSvgDocument(source);

    expect(svg.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
    expect(svg.getAttribute("viewBox")).toBe("0 0 1200 630");
    expect(source).toContain("OmniKit");
    expect(source).not.toMatch(LEGACY_NEON_RE);
    expect(source).not.toMatch(BLUR_FILTER_RE);
    expect(source).toMatch(VERMILION_HEX_RE);
  });

  it("public/og-image.png exists with valid PNG signature and 1200x630 IHDR dimensions", () => {
    const pngPath = resolve(PUBLIC_DIR, "og-image.png");
    expect(existsSync(pngPath)).toBe(true);

    const data = readFileSync(pngPath);
    expect(data.length).toBeGreaterThanOrEqual(24);
    expect(data.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
    expect(data.subarray(12, 16).toString("ascii")).toBe("IHDR");
    expect(data.readUInt32BE(16)).toBe(1200);
    expect(data.readUInt32BE(20)).toBe(630);
  });
});
