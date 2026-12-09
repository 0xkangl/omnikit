import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("static release satisfies the route, content, asset and discovery contracts", () => {
  const checker = fileURLToPath(
    new URL("./check-artifacts.py", import.meta.url),
  );
  execFileSync("python3", [checker], { stdio: "inherit" });
});

test("homepage tool links remain available when the entry module cannot load", async () => {
  const { readFile } = await import("node:fs/promises");
  const { JSDOM } = await import("jsdom");
  const html = await readFile("dist/index.html", "utf8");
  // Run inline bootstrap scripts while leaving external modules unavailable.
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "https://omnikit.run/",
  });
  try {
    const link = dom.window.document.querySelector('a[href="/json"]');
    assert.ok(link, "the server-rendered directory must include the JSON tool");
    assert.equal(link.closest("[hidden], [inert], [aria-hidden=true]"), null);
    for (let node = link; node; node = node.parentElement) {
      assert.notEqual(
        node.inert,
        true,
        "tool link is inside an inert container",
      );
    }
  } finally {
    dom.window.close();
  }
});

for (const document of ["privacy", "terms"]) {
  test(`the ${document} contact section provides an email destination`, async () => {
    const { readFile } = await import("node:fs/promises");
    const { JSDOM } = await import("jsdom");
    const html = await readFile(`dist/tnc/${document}.html`, "utf8");
    const dom = new JSDOM(html);
    try {
      const link = dom.window.document.querySelector(
        '#contact a[href="mailto:contact@omnikit.run"]',
      );
      assert.ok(
        link?.textContent.trim(),
        "expected a named contact email link",
      );
    } finally {
      dom.window.close();
    }
  });
}

function luminance(cssColor) {
  const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(cssColor);
  assert.ok(channels, `expected an opaque RGB color, got ${cssColor}`);
  const [red, green, blue] = channels.slice(1).map((value) => {
    const channel = Number(value) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

for (const dark of [false, true]) {
  test(`small secondary and danger buttons meet 4.5:1 contrast in the ${dark ? "dark" : "light"} theme`, async () => {
    const { readFile } = await import("node:fs/promises");
    const { JSDOM } = await import("jsdom");
    const dom = new JSDOM(await readFile("dist/csv.html", "utf8"));
    try {
      const { document, getComputedStyle } = dom.window;
      document.documentElement.classList.toggle("dark", dark);
      for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
        const style = document.createElement("style");
        style.textContent = await readFile(
          "dist" + link.getAttribute("href"),
          "utf8",
        );
        document.head.append(style);
      }
      const localized = JSON.parse(
        document.getElementById("page-state").textContent,
      ).messages;
      for (const label of [
        localized.csv.csvToJson,
        localized.common.clearAll,
      ]) {
        const button = [...document.querySelectorAll("button")].find(
          (node) => node.textContent.trim() === label,
        );
        assert.ok(button, `missing ${label} control`);
        button.disabled = false;
        const foreground = luminance(getComputedStyle(button).color);
        let node = button;
        while (
          node &&
          getComputedStyle(node).backgroundColor === "rgba(0, 0, 0, 0)"
        )
          node = node.parentElement;
        assert.ok(node, "expected a painted background behind the button");
        const background = luminance(getComputedStyle(node).backgroundColor);
        const ratio =
          (Math.max(foreground, background) + 0.05) /
          (Math.min(foreground, background) + 0.05);
        assert.ok(ratio >= 4.5, `${label} contrast is ${ratio.toFixed(2)}:1`);
      }
    } finally {
      dom.window.close();
    }
  });
}

test("production bundling includes the eight optional Markdown fence grammars", async () => {
  const { build } = await import("vite");
  const { mkdtemp, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join, resolve } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const directory = await mkdtemp(join(tmpdir(), "omnikit-prism-"));
  try {
    // Build the same browser modules as the Markdown route, with a small entry
    // exposing the renderer instead of mounting the entire React application.
    const entry = join(directory, "probe.mjs");
    await writeFile(
      entry,
      `export * as highlight from ${JSON.stringify(resolve("src/libs/markdown/highlight.ts"))};
export { renderMarkdown } from ${JSON.stringify(resolve("src/libs/markdown/render.ts"))};`,
    );
    await build({
      configFile: false,
      logLevel: "error",
      build: {
        outDir: join(directory, "out"),
        copyPublicDir: false,
        minify: false,
        lib: { entry, formats: ["es"], fileName: () => "probe.mjs" },
        rolldownOptions: { output: { chunkFileNames: "[name]-[hash].mjs" } },
      },
    });
    const { highlight, renderMarkdown } = await import(
      pathToFileURL(join(directory, "out/probe.mjs"))
    );
    await highlight.ensureLanguagesLoaded?.();
    const samples = {
      typescript: "const n: number = 1",
      python: "def f(): pass",
      bash: "echo hello",
      json: '{"id": 2}',
      sql: "SELECT 1",
      yaml: "name: value",
      go: "package main",
      rust: "fn main() {}",
    };
    const missing = Object.entries(samples).filter(([language, sample]) => {
      const html = renderMarkdown(["```" + language, sample, "```"].join("\n"));
      return (
        !html.includes('class="language-' + language + '"') ||
        !html.includes('class="token ')
      );
    });
    assert.deepEqual(
      missing.map(([language]) => language),
      [],
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("dist/404.html includes theme bootstrap, favicon, and quick-launch tool links", async () => {
  const { readFile } = await import("node:fs/promises");
  const { JSDOM } = await import("jsdom");
  const html = await readFile("dist/404.html", "utf8");
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    const colorScheme = document.querySelector(
      'meta[name="color-scheme"][content="light dark"]',
    );
    assert.ok(
      colorScheme,
      '404.html must include <meta name="color-scheme" content="light dark">',
    );

    const hasThemeBootstrap = [...document.querySelectorAll("script")].some(
      (script) => !script.src && script.textContent.includes("okrun:th"),
    );
    assert.ok(
      hasThemeBootstrap,
      "404.html must include an inline theme bootstrap script checking okrun:th",
    );

    const hasFavicon = Boolean(
      document.querySelector('link[href="/favicon.svg"], img[src="/favicon.svg"]'),
    );
    assert.ok(hasFavicon, "404.html must reference /favicon.svg");

    const hrefList = [...document.querySelectorAll("a[href]")].map((link) =>
      link.getAttribute("href"),
    );
    const expectedQuickLaunch = [
      "/json",
      "/base64",
      "/password",
      "/jwt",
      "/diff",
      "/uuid",
    ];
    for (const path of expectedQuickLaunch) {
      assert.ok(
        hrefList.includes(path),
        `404.html must include a quick-launch link to ${path}`,
      );
    }
    assert.ok(
      hrefList.indexOf("/password") < hrefList.indexOf("/jwt"),
      "404.html must list /password before /jwt",
    );
    assert.ok(
      !hrefList.includes("/hashing"),
      "404.html must replace /hashing in quick-launch links",
    );
  } finally {
    dom.window.close();
  }
});

test("legal pages omit retired ad-network and language-cookie claims while documenting okrun:th", async () => {
  const { readFile } = await import("node:fs/promises");
  const termsHtml = await readFile("dist/tnc/terms.html", "utf8");
  const privacyHtml = await readFile("dist/tnc/privacy.html", "utf8");

  assert.doesNotMatch(
    termsHtml,
    /third-party ad networks|advertising partners/i,
    "dist/tnc/terms.html must not mention third-party ad networks or advertising partners",
  );
  assert.ok(
    !privacyHtml.includes("Language preferences may be stored in a cookie"),
    "dist/tnc/privacy.html must not mention retired language cookies",
  );
  assert.ok(
    privacyHtml.includes("okrun:th"),
    "dist/tnc/privacy.html must document the okrun:th theme cookie",
  );
});

test("dist/index.html preloads Latin Inter woff2 and ships no space-grotesk font files", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const { JSDOM } = await import("jsdom");
  const html = await readFile("dist/index.html", "utf8");
  const dom = new JSDOM(html);
  try {
    const preloads = [
      ...dom.window.document.querySelectorAll('link[rel="preload"][as="font"]'),
    ];
    const interPreload = preloads.find((link) =>
      /inter.*latin.*\.woff2$/i.test(link.getAttribute("href") ?? ""),
    );
    assert.ok(
      interPreload,
      "dist/index.html must preload a Latin Inter .woff2 font",
    );
  } finally {
    dom.window.close();
  }

  const assets = await readdir("dist/assets");
  const spaceGroteskFiles = assets.filter((name) =>
    /space-grotesk/i.test(name),
  );
  assert.deepEqual(
    spaceGroteskFiles,
    [],
    "dist/assets/ must not contain any space-grotesk font files",
  );
});
