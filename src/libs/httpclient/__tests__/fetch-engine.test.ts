import { describe, it, expect } from "vitest";
import {
  detectBodyType,
  parseSetCookieHeaders,
  buildRequest,
  parseResponse,
} from "../fetch-engine";
import { DEFAULT_REQUEST_CONFIG } from "../types";

describe("detectBodyType", () => {
  it("detects JSON from Content-Type header", () => {
    expect(detectBodyType("application/json", '{"ok":true}')).toBe("json");
  });

  it("detects JSON from charset variant", () => {
    expect(detectBodyType("application/json; charset=utf-8", "{}")).toBe("json");
  });

  it("detects JSON from vendor type", () => {
    expect(detectBodyType("application/vnd.api+json", '{"data":[]}')).toBe("json");
  });

  it("detects HTML from Content-Type", () => {
    expect(detectBodyType("text/html", "<html></html>")).toBe("html");
  });

  it("detects XML from Content-Type", () => {
    expect(detectBodyType("application/xml", "<root/>")).toBe("xml");
  });

  it("detects XML from text/xml", () => {
    expect(detectBodyType("text/xml", "<root/>")).toBe("xml");
  });

  it("detects binary from application/octet-stream", () => {
    expect(detectBodyType("application/octet-stream", new ArrayBuffer(8))).toBe("binary");
  });

  it("detects binary from image/png", () => {
    expect(detectBodyType("image/png", new ArrayBuffer(8))).toBe("binary");
  });

  it("detects a binary body without a recognized media type", () => {
    expect(detectBodyType("application/x-custom", new ArrayBuffer(8))).toBe("binary");
  });

  it("falls back to text for text/plain", () => {
    expect(detectBodyType("text/plain", "hello")).toBe("text");
  });

  it("detects JSON from body content when no Content-Type hint", () => {
    expect(detectBodyType("text/plain", '{"key":"value"}')).toBe("json");
  });

  it("detects JSON array from body content", () => {
    expect(detectBodyType("text/plain", "[1,2,3]")).toBe("json");
  });

  it("detects HTML from body content starting with <!doctype", () => {
    expect(detectBodyType("text/plain", "<!DOCTYPE html>")).toBe("html");
  });

  it("detects HTML from body content starting with <html", () => {
    expect(detectBodyType("text/plain", "<html><body>")).toBe("html");
  });

  it("detects XML from body starting with <?xml", () => {
    expect(detectBodyType("text/plain", '<?xml version="1.0"?>')).toBe("xml");
  });

  it("returns text for unrecognized content", () => {
    expect(detectBodyType("application/unknown", "some data")).toBe("text");
  });

  it("returns text for empty string", () => {
    expect(detectBodyType("text/plain", "")).toBe("text");
  });
});

describe("parseSetCookieHeaders", () => {
  it("parses a simple cookie", () => {
    const result = parseSetCookieHeaders(["session=abc123"]);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("session");
    expect(result[0].value).toBe("abc123");
  });

  it("parses cookie with attributes", () => {
    const result = parseSetCookieHeaders(["sid=xyz; Path=/; HttpOnly; Secure"]);
    expect(result[0].path).toBe("/");
    expect(result[0].httpOnly).toBe(true);
    expect(result[0].secure).toBe(true);
  });

  it("handles SameSite=Lax", () => {
    const result = parseSetCookieHeaders(["sid=123; SameSite=Lax"]);
    expect(result[0].sameSite).toBe("Lax");
  });

  it("handles SameSite=None", () => {
    const result = parseSetCookieHeaders(["sid=123; SameSite=None"]);
    expect(result[0].sameSite).toBe("None");
  });

  it("returns empty array for empty input", () => {
    expect(parseSetCookieHeaders([])).toEqual([]);
  });

  it("parses multiple cookies", () => {
    const result = parseSetCookieHeaders(["a=1", "b=2"]);
    expect(result).toHaveLength(2);
  });

  it("parses Expires attribute", () => {
    const result = parseSetCookieHeaders(["sid=123; Expires=Wed, 09 Jun 2021 10:18:14 GMT"]);
    expect(result[0].expires).toBe("Wed, 09 Jun 2021 10:18:14 GMT");
  });

  it("handles cookie with no value", () => {
    const result = parseSetCookieHeaders(["flag"]);
    expect(result[0].name).toBe("flag");
    expect(result[0].value).toBe("");
  });
});

it("preserves the origin and URL contents of direct requests", () => {
  const config = { ...DEFAULT_REQUEST_CONFIG, url: "http://localhost:8080/path" };
  expect(buildRequest(config, null).request.url).toBe(config.url);
  const nested = "https://example.org/?next=http://localhost/path";
  expect(buildRequest({ ...config, url: nested }, null).request.url).toBe(nested);
});

it.each(["/path", "example.com", "file:///tmp/test"])("rejects non-HTTP destinations %s", (url) => {
  const config = { ...DEFAULT_REQUEST_CONFIG, url };
  expect(() => buildRequest(config, null)).toThrow();
});

it("keeps original binary bytes for download while previewing just the first 4 KiB", async () => {
  const bytes = new Uint8Array(4100).fill(255);
  bytes.set([0, 128, 254]);
  const result = await parseResponse(
    new Response(bytes, { headers: { "content-type": "application/octet-stream" } }),
    Date.now()
  );
  expect(result.body).toContain("00 80 fe");
  expect(result.body).toContain("(4 more bytes)");
  expect(result.size).toBe(bytes.length);
  expect(new Uint8Array(await result.downloadBlob!.arrayBuffer())).toEqual(bytes);
});

it.each(["font/woff2", "application/wasm", "application/x-custom", ""])(
  "keeps an exact download and hex preview for binary bytes with MIME %s",
  async (contentType) => {
    const bytes = Uint8Array.of(0, 128, 254, 255);
    const result = await parseResponse(
      new Response(bytes, { headers: { "content-type": contentType } }),
      Date.now()
    );
    expect(result.bodyType).toBe("binary");
    expect(result.body).toContain("00 80 fe ff");
    expect(new Uint8Array(await result.downloadBlob!.arrayBuffer())).toEqual(bytes);
  }
);
it("sniffs JSON content even when the response is labeled application/pdf", async () => {
  const body = '{"ok":true}';
  const result = await parseResponse(
    new Response(body, { headers: { "content-type": "application/pdf" } }),
    Date.now()
  );

  expect(result.bodyType).toBe("json");
  expect(result.body).toBe(body);
  expect(await result.downloadBlob!.text()).toBe(body);
});

it("preserves the original BOM and byte count when decoding a text preview", async () => {
  const bytes = Uint8Array.of(0xef, 0xbb, 0xbf, 0x48, 0x69);
  const result = await parseResponse(
    new Response(bytes, { headers: { "content-type": "text/plain" } }),
    Date.now()
  );
  expect(result.body).toBe("Hi");
  expect(result.size).toBe(bytes.length);
  expect(new Uint8Array(await result.downloadBlob!.arrayBuffer())).toEqual(bytes);
});
