import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../markdown/render";

describe("renderMarkdown image loading", () => {
  it("keeps labels and links while withholding network image elements by default", () => {
    const input =
      "![Chart](https://example.test/chart.png) ![Logo][logo] ![Local](/diagram.png)\n\n[Read more](https://example.test/)\n\n[logo]: //example.test/logo.png";

    const html = renderMarkdown(input);

    expect(html).not.toContain("<img");
    expect(html).toContain("Chart");
    expect(html).toContain("Logo");
    expect(html).toContain("Local");
    expect(html).toContain('<a href="https://example.test/">Read more</a>');
  });

  it("retains inline images and only includes network images after opting in", () => {
    const input =
      "![Chart](//example.test/chart.png) ![Inline](data:image/png;base64,iVBORw0KGgo=)";

    expect(renderMarkdown(input)).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(renderMarkdown(input, true)).toContain('src="//example.test/chart.png"');
    expect(renderMarkdown(input)).not.toContain("example.test");
  });

  it("keeps image-bearing Mermaid blocks inert while network images are disabled", () => {
    const input = '```mermaid\nflowchart TD\n  A@{ img: "https://example.test/chart.png" }\n```';

    expect(renderMarkdown(input)).not.toContain('class="mermaid"');
    expect(renderMarkdown(input, true)).toContain('class="mermaid"');
    expect(renderMarkdown("```mermaid\nflowchart TD\n  A --> B\n```")).toContain('class="mermaid"');
  });
});
