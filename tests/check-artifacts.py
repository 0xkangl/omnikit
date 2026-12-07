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
LANGUAGES = "en zh-hans zh-hant".split()
INVENTORY = Path(__file__).with_name("fixtures").joinpath("page-slugs.txt").read_text().split()
SLUGS = ["", "tnc/terms", "tnc/privacy", *INVENTORY]
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
RETIRED_SLUGS = (
    "batch", "bip39", "color", "cron", "dbviewer", "httpclient", "image-compress",
    "image-convert",
    "image-crop", "image-resize", "image-rotate", "image-to-pdf", "image-watermark",
    "pdf-compress", "pdf-merge", "pdf-split", "pdf-to-image", "pdf-watermark",
    "recipe", "regex", "sqlformat", "storageunit", "textcase", "visual-media",
    "wallet", "workflows",
)
RETIRED_URL = re.compile(
    r"/(?:" + "|".join(map(re.escape, RETIRED_SLUGS)) + r""")(?:[./"'?#<)\s]|$)"""
)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = {}
        self.stack = []
        self.text = {"title": [], "h1": [], "body": []}

    def handle_starttag(self, tag, attrs):
        if tag in {"meta", "link", "script", "html"}:
            self.elements.setdefault(tag, []).append(dict(attrs))
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in self.stack:
            del self.stack[len(self.stack) - self.stack[::-1].index(tag) - 1:]

    def handle_data(self, data):
        if data.strip() and not {"script", "style", "noscript"}.intersection(self.stack):
            for tag in self.text.keys() & set(self.stack):
                self.text[tag].append(data.strip())


def alternatives(slug):
    urls = {}
    for lang in LANGUAGES:
        parts = [lang if lang != "en" else "", slug]
        urls[lang] = (SITE + "/" + "/".join(filter(None, parts))).rstrip("/")
    return {**urls, "x-default": urls["en"]}


def check_page(lang, urls):
    canonical = urls[lang]
    rel = urlsplit(canonical).path.strip("/")
    file = DIST / (rel + ".html" if rel else "index.html")
    assert file.is_file(), f"{canonical}: missing {file}"
    if rel:
        directory_index = DIST / rel / "index.html"
        assert not directory_index.exists(), f"{canonical}: unexpected {directory_index}"
    html = file.read_text()
    assert not RETIRED_URL.search(html), f"{file}: links to a retired tool"
    page = Page()
    page.feed(html)
    assert page.elements["html"][0]["lang"].lower() == lang, file
    assert page.text["title"] and page.text["body"], file
    assert len(" ".join(page.text["body"])) > 40, file
    meta = {x.get("property", x.get("name")): x.get("content") for x in page.elements["meta"]}
    assert all(meta.get(k) for k in ["description", "og:title", "og:description", "og:image"]), file
    links = page.elements["link"]
    assert any(x.get("rel") == "canonical" and x["href"].rstrip("/") == canonical for x in links), file
    assert {x["hreflang"].lower(): x["href"].rstrip("/") for x in links if "hreflang" in x} == urls, file
    assert not re.search(r'/_next/|/_vercel/|/(?:watermark-remover|token-counter)(?:/|["?#])', html), file
    assets = [x["src"] for x in page.elements.get("script", []) if "src" in x]
    assets += [x["href"] for x in links if x.get("rel") in {"stylesheet", "modulepreload"}]
    for asset in assets:
        url = urlsplit(urljoin(canonical, asset))
        if url.netloc == urlsplit(SITE).netloc:
            assert (DIST / url.path.lstrip("/")).is_file(), (file, asset)
        if rel in {"", lang}:
            assert not re.search(r'sqlite.*\.wasm|ort-wasm', asset), (file, asset)
    return " ".join(page.text["title"]), " ".join(page.text["body"])


def check():
    retired_urls = {url for slug in RETIRED_SLUGS for url in alternatives(slug).values()}
    for url in sorted(retired_urls):
        rel = urlsplit(url).path.lstrip("/")
        assert not (DIST / f"{rel}.html").exists(), f"{url}: retired page is still published"
        assert not (DIST / rel / "index.html").exists(), f"{url}: retired page is still published"
    locale_dirs = {path.name for path in (DIST / "locales").iterdir() if path.is_dir()}
    assert locale_dirs == set(LANGUAGES), locale_dirs
    for lang in LANGUAGES:
        tool_copy = json.loads((DIST / "locales" / lang / "tools.json").read_text())
        assert not set(RETIRED_SLUGS).intersection(tool_copy), lang
    entries = {}
    for item in ET.parse(DIST / "sitemap.xml").getroot().findall("{*}url"):
        loc = item.findtext("{*}loc").rstrip("/")
        assert loc not in entries, loc
        entries[loc] = {x.attrib["hreflang"].lower(): x.attrib["href"].rstrip("/")
                        for x in item.findall("{*}link")}
        assert not retired_urls.intersection([loc, *entries[loc].values()]), loc
    assert len(entries) == len(LANGUAGES) * len(SLUGS), len(entries)
    for slug in SLUGS:
        urls = alternatives(slug)
        for lang in LANGUAGES:
            assert entries.get(urls[lang]) == urls, urls[lang]
            title, body = check_page(lang, urls)
            if slug == "base64":
                copy = json.loads((DIST / "locales" / lang / "tools.json").read_text())["base64"]
                assert copy["title"] in title, urls[lang]
                labels = json.loads((DIST / "locales" / lang / "common.json").read_text())
                assert labels["encode"] in body and labels["decode"] in body, urls[lang]
    assert "404" in (DIST / "404.html").read_text()
    assert len(list(DIST.rglob("*.html"))) == len(entries) + 1, "unexpected HTML pages"
    assert SITE + "/sitemap.xml" in (DIST / "robots.txt").read_text()
    llms = (DIST / "llms.txt").read_text()
    for slug in INVENTORY:
        assert re.search(re.escape(SITE + "/" + slug) + r'(?=[)\s]|$)', llms), slug
    assert "watermark-remover" not in llms
    assert "/token-counter" not in llms
    assert not RETIRED_URL.search(llms), "llms.txt: links to a retired tool"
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
        assert not re.search(r'\s301!?\s*$', redirects.read_text(), re.MULTILINE)
    print(f"Verified {len(entries)} canonical pages and discovery files")


if __name__ == "__main__":
    check()
