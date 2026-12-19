"""Check the built release against the supported public route inventory."""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

DIST = Path(sys.argv[1] if len(sys.argv) > 1 else "dist")
SITE = os.getenv("SITE_URL", "https://omnikit.run").rstrip("/")
RETIRED_LOCALES = ("zh-hans", "zh-hant")
ENGLISH_NAMESPACES = (
    "common", "tools", "home", "terms", "privacy",
    "ascii", "base64", "checksum", "cipher", "connection-string", "csv", "diff", "folder-diff",
    "hashing", "htmlcode", "httpstatus", "json", "jwt", "markdown", "numbase",
    "password", "qrcode", "sshkey", "unixtime", "urlencoder", "uuid", "yaml",
)
INVENTORY = Path(__file__).with_name("fixtures").joinpath("page-slugs.txt").read_text().split()
SLUGS = ["", "tnc/terms", "tnc/privacy", *INVENTORY]
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
RETIRED_SLUGS = (
    "batch", "bip39", "color", "cron", "dbviewer", "encoding-conversion", "generators",
    "httpclient", "image-compress", "image-convert",
    "image-crop", "image-resize", "image-rotate", "image-to-pdf", "image-watermark",
    "pdf-compress", "pdf-merge", "pdf-split", "pdf-to-image", "pdf-watermark",
    "recipe", "reference-lookup", "regex", "security-crypto", "sqlformat", "storageunit",
    "text-processing", "textcase", "visual-media",
    "wallet", "workflows",
)
RETIRED_URL = re.compile(
    r"/(?:" + "|".join(map(re.escape, RETIRED_SLUGS)) + r""")(?:[./"'?#<)\s]|$)"""
)
RETIRED_LOCALE_URL = re.compile(
    r"/(?:" + "|".join(RETIRED_LOCALES) + r""")(?:[./"'?#<)\s]|$)""", re.IGNORECASE
)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = {}
        self.has_hreflang = False
        self.schemas = []
        self.stack = []
        self.text = {"title": [], "h1": [], "body": []}

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if "hreflang" in attributes:
            self.has_hreflang = True
        if tag in {"meta", "link", "script", "html", "button"}:
            self.elements.setdefault(tag, []).append(attributes)
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in self.stack:
            del self.stack[len(self.stack) - self.stack[::-1].index(tag) - 1:]

    def handle_data(self, data):
        if (
            self.stack
            and self.stack[-1] == "script"
            and self.elements["script"][-1].get("type") == "application/ld+json"
        ):
            self.schemas.append(json.loads(data))
        if data.strip() and not {"script", "style", "noscript"}.intersection(self.stack):
            for tag in self.text.keys() & set(self.stack):
                self.text[tag].append(data.strip())


def check_page(slug):
    canonical = SITE + ("/" + slug if slug else "")
    file = DIST / (slug + ".html" if slug else "index.html")
    assert file.is_file(), f"{canonical}: missing {file}"
    if slug:
        directory_index = DIST / slug / "index.html"
        assert not directory_index.exists(), f"{canonical}: unexpected {directory_index}"
    html = file.read_text()
    assert not RETIRED_URL.search(html), f"{file}: links to a retired page"
    assert not RETIRED_LOCALE_URL.search(html), f"{file}: links to a retired locale"
    page = Page()
    page.feed(html)
    assert page.elements["html"][0]["lang"].lower() == "en", file
    assert page.text["title"] and page.text["body"], file
    assert len(" ".join(page.text["body"])) > 40, file
    meta = {x.get("property", x.get("name")): x.get("content") for x in page.elements["meta"]}
    assert all(meta.get(k) for k in ["description", "og:title", "og:description", "og:image"]), file
    assert meta.get("og:locale") == "en_US" and "og:locale:alternate" not in meta, file
    links = page.elements["link"]
    assert [x["href"].rstrip("/") for x in links if x.get("rel") == "canonical"] == [canonical], file
    assert not page.has_hreflang, f"{file}: hreflang"
    assert all(
        button.get("aria-label", "").casefold() != "language"
        for button in page.elements.get("button", [])
    ), f"{file}: language switcher remains"
    assert not re.search(r'/_next/|/_vercel/|/(?:watermark-remover|token-counter)(?:/|["?#])', html), file
    assets = [x["src"] for x in page.elements.get("script", []) if "src" in x]
    assets += [x["href"] for x in links if x.get("rel") in {"stylesheet", "modulepreload"}]
    for asset in assets:
        url = urlsplit(urljoin(canonical, asset))
        if url.netloc == urlsplit(SITE).netloc:
            assert (DIST / url.path.lstrip("/")).is_file(), (file, asset)
        if not slug:
            assert not re.search(r'sqlite.*\.wasm|ort-wasm', asset), (file, asset)
    if slug in INVENTORY:
        breadcrumbs = [
            schema["itemListElement"]
            for schema in page.schemas
            if schema.get("@type") == "BreadcrumbList"
        ]
        assert len(breadcrumbs) == 1, f"{file}: expected a single BreadcrumbList"
        assert [(item["position"], item["item"]) for item in breadcrumbs[0]] == [
            (1, SITE), (2, canonical),
        ], f"{file}: expected a breadcrumb from the homepage to the tool"
    return " ".join(page.text["title"]), " ".join(page.text["body"])


def check():
    for locale in RETIRED_LOCALES:
        for path in (DIST / f"{locale}.html", DIST / locale, DIST / "locales" / locale):
            assert not path.exists(), f"{path}: retired locale is still published"
    for slug in RETIRED_SLUGS:
        assert not (DIST / f"{slug}.html").exists(), f"/{slug}: retired page is still published"
        assert not (DIST / slug / "index.html").exists(), f"/{slug}: retired page is still published"

    locales = DIST / "locales"
    assert {path.name for path in locales.iterdir()} == {"en"}, "unexpected locales"
    assert {file.name for file in (locales / "en").glob("*.json")} == {
        f"{namespace}.json" for namespace in ENGLISH_NAMESPACES
    }, "unexpected English message resources"
    tools = json.loads((locales / "en" / "tools.json").read_text())
    assert not set(RETIRED_SLUGS).intersection(tools), "retired tool in English messages"

    sitemap = ET.parse(DIST / "sitemap.xml").getroot()
    assert not any("hreflang" in item.attrib for item in sitemap.iter()), "hreflang in sitemap"
    entries = [item.findtext("{*}loc").rstrip("/") for item in sitemap.findall("{*}url")]
    expected_urls = {SITE + ("/" + slug if slug else "") for slug in SLUGS}
    assert len(entries) == len(expected_urls) and set(entries) == expected_urls, "unexpected sitemap URLs"

    for slug in SLUGS:
        title, body = check_page(slug)
        if slug == "base64":
            assert "Base64 Encoder & Decoder" in title, slug
            assert "Encode" in body and "Decode" in body, slug

    html = (DIST / "404.html").read_text()
    assert not RETIRED_URL.search(html), "404.html: links to a retired page"
    assert not RETIRED_LOCALE_URL.search(html), "404.html: links to a retired locale"
    not_found = Page()
    not_found.feed(html)
    assert not_found.elements["html"][0]["lang"].lower() == "en", "404.html: wrong language"
    assert "404" in " ".join(not_found.text["title"]), "404.html: missing 404 title"
    assert "Page not found" in " ".join(not_found.text["h1"]), "404.html: missing heading"
    assert not not_found.has_hreflang, "404.html: hreflang"
    assert len(list(DIST.rglob("*.html"))) == len(expected_urls) + 1, "unexpected HTML pages"
    assert SITE + "/sitemap.xml" in (DIST / "robots.txt").read_text()
    llms = (DIST / "llms.txt").read_text()
    assert not RETIRED_LOCALE_URL.search(llms), "llms.txt: links to a retired locale"
    for slug in INVENTORY:
        assert re.search(re.escape(SITE + "/" + slug) + r'(?=[)\s]|$)', llms), slug
    assert "watermark-remover" not in llms
    assert "/token-counter" not in llms
    assert not RETIRED_URL.search(llms), "llms.txt: links to a retired page"
    key = "90949b5c2bdf4cad96c4f0acd22d09a6"
    assert (DIST / (key + ".txt")).read_text().strip() == key
    for file in DIST.rglob("*"):
        rel = file.relative_to(DIST).as_posix().lower()
        assert "token-counter" not in rel, rel
        assert not RETIRED_URL.search("/" + rel), rel
        assert not re.search(r"(^|/)(pdfjs/|pdf\.worker\.|pdf-[^/]+\.js$)", rel), rel
        assert not re.search(r"dbviewer|sql-wasm.*\.wasm$", rel), rel
        assert not re.search(r'(^|/)(_next|_vercel|onnx|api|watermark-remover)(/|$)|mi-?gan|ort-wasm|\.onnx$', rel), rel
    redirects = DIST / "_redirects"
    if redirects.exists():
        rules = redirects.read_text()
        assert not RETIRED_URL.search(rules), "_redirects: rule for a retired page"
        assert not RETIRED_LOCALE_URL.search(rules), "_redirects: rule for a retired locale"
        assert not re.search(r'\s301!?\s*$', rules, re.MULTILINE)
    print(f"Verified {len(entries)} canonical pages and discovery files")


if __name__ == "__main__":
    check()
