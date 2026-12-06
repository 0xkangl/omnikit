import type { RequestConfig, ResponseBodyType, CookieData } from "./types";
import type { ResponseData } from "./types";

export function detectBodyType(contentType: string, body: string | ArrayBuffer): ResponseBodyType {
  const ct = contentType.toLowerCase();

  if (
    ct.includes("application/json") ||
    (ct.includes("application/vnd.") && ct.includes("+json"))
  ) {
    return "json";
  }
  if (ct.includes("text/html")) {
    return "html";
  }
  if (ct.includes("application/xml") || ct.includes("text/xml")) {
    return "xml";
  }
  if (
    ct.includes("application/octet-stream") ||
    ct.startsWith("font/") ||
    ct.split(";")[0].trim() === "application/wasm" ||
    ct.includes("image/") ||
    ct.includes("video/") ||
    ct.includes("audio/") ||
    ct.includes("application/pdf") ||
    ct.includes("application/zip") ||
    ct.includes("application/gzip") ||
    body instanceof ArrayBuffer
  ) {
    return "binary";
  }

  if (typeof body === "string") {
    const trimmed = body.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        JSON.parse(trimmed);
        return "json";
      } catch {
        // not valid JSON
      }
    }
    if (
      trimmed.toLowerCase().startsWith("<!doctype") ||
      trimmed.toLowerCase().startsWith("<html")
    ) {
      return "html";
    }
    if (trimmed.startsWith("<?xml")) {
      return "xml";
    }
  }

  return "text";
}

export function parseSetCookieHeaders(setCookieHeaders: string[]): CookieData[] {
  if (!setCookieHeaders || setCookieHeaders.length === 0) {
    return [];
  }

  return setCookieHeaders.map((header: string) => {
    const parts = header.split(";").map((p) => p.trim());
    const [nameValue, ...attributes] = parts;
    const eqIndex = nameValue.indexOf("=");
    const name = eqIndex >= 0 ? nameValue.substring(0, eqIndex) : nameValue;
    const value = eqIndex >= 0 ? nameValue.substring(eqIndex + 1) : "";

    const cookie: CookieData = { name, value };

    for (const attr of attributes) {
      const attrLower = attr.toLowerCase();
      if (attrLower === "httponly") {
        cookie.httpOnly = true;
      } else if (attrLower === "secure") {
        cookie.secure = true;
      } else if (attrLower.startsWith("samesite=")) {
        cookie.sameSite = attr.substring("samesite=".length);
      } else if (attrLower.startsWith("path=")) {
        cookie.path = attr.substring("path=".length);
      } else if (attrLower.startsWith("expires=")) {
        cookie.expires = attr.substring("expires=".length);
      }
    }

    return cookie;
  });
}

function buildUrl(baseUrl: string, params: RequestConfig["params"]): string {
  if (!URL.canParse(baseUrl)) throw new Error("Enter an absolute HTTP or HTTPS URL.");
  const url = new URL(baseUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Enter an absolute HTTP or HTTPS URL.");
  }

  for (const p of params) {
    if (p.enabled && p.key) {
      url.searchParams.append(p.key, p.value);
    }
  }

  return url.toString();
}

function buildHeaders(config: RequestConfig): Headers {
  const headers = new Headers();
  for (const h of config.headers) {
    if (h.enabled && h.key) {
      headers.set(h.key, h.value);
    }
  }

  if (config.authType === "bearer" && config.bearerToken) {
    headers.set("Authorization", `Bearer ${config.bearerToken}`);
  } else if (config.authType === "basic" && config.basicUser) {
    headers.set("Authorization", `Basic ${btoa(`${config.basicUser}:${config.basicPass}`)}`);
  }

  return headers;
}

function buildBody(config: RequestConfig, headers: Headers): BodyInit | null {
  if (config.method === "GET" || config.method === "HEAD") return null;

  if (config.bodyType === "json") {
    headers.set("Content-Type", "application/json");
    return config.bodyContent;
  }
  if (config.bodyType === "urlencoded") {
    headers.set("Content-Type", "application/x-www-form-urlencoded");
    return config.formData
      .filter((p) => p.enabled && p.key)
      .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
      .join("&");
  }
  if (config.bodyType === "form-data") {
    const fd = new FormData();
    for (const p of config.formData) {
      if (p.enabled && p.key) {
        fd.append(p.key, p.value);
      }
    }
    return fd;
  }
  if (config.bodyType === "raw") {
    return config.bodyContent;
  }
  return null;
}

export function buildRequest(
  config: RequestConfig,
  timeoutMs: number | null
): { request: Request; controller: AbortController } {
  const controller = new AbortController();
  const url = buildUrl(config.url, config.params);
  const headers = buildHeaders(config);
  const body = buildBody(config, headers);

  const request = new Request(url, {
    method: config.method,
    headers,
    body,
    signal: controller.signal,
  });

  if (timeoutMs !== null) {
    setTimeout(() => controller.abort(), timeoutMs);
  }

  return { request, controller };
}

export async function parseResponse(response: Response, startTime: number): Promise<ResponseData> {
  const contentType = response.headers.get("Content-Type") || "";
  const downloadBlob = await response.blob();
  let bodyType = detectBodyType(contentType, "");
  let sample: ArrayBuffer | undefined;
  if (
    bodyType === "binary" ||
    (bodyType === "text" && !contentType.toLowerCase().startsWith("text/"))
  ) {
    sample = await downloadBlob.slice(0, 4096).arrayBuffer();
    if (bodyType !== "binary" && isBinarySample(sample, downloadBlob.size)) bodyType = "binary";
  }
  const body =
    bodyType === "binary" && sample
      ? bufferToString(sample, downloadBlob.size)
      : await downloadBlob.text();
  if (bodyType !== "binary") bodyType = detectBodyType(contentType, body);

  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const setCookie = response.headers.getSetCookie?.() ?? [];

  return {
    status: response.status,
    statusText: response.statusText,
    headers,
    body,
    bodyType,
    downloadBlob,
    size: downloadBlob.size,
    timing: { total: Date.now() - startTime },
    cookies: parseSetCookieHeaders(setCookie),
    redirected: response.redirected,
    finalUrl: response.url,
    timestamp: Date.now(),
  };
}

function isBinarySample(sample: ArrayBuffer, totalSize: number): boolean {
  if (new Uint8Array(sample).includes(0)) return true;
  try {
    // A preview may end in the middle of a valid UTF-8 character.
    new TextDecoder("utf-8", { fatal: true }).decode(sample, {
      stream: sample.byteLength < totalSize,
    });
    return false;
  } catch {
    return true;
  }
}

function bufferToString(buffer: ArrayBuffer, totalSize: number): string {
  const bytes = new Uint8Array(buffer);
  const lines: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 16) {
    const slice = bytes.slice(offset, Math.min(offset + 16, bytes.length));
    const hex = Array.from(slice)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(" ");
    const ascii = Array.from(slice)
      .map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : "."))
      .join("");
    const addr = offset.toString(16).padStart(8, "0");
    lines.push(`${addr}  ${hex.padEnd(48)}  |${ascii}|`);
  }
  if (totalSize > bytes.length) {
    lines.push(`... (${totalSize - bytes.length} more bytes)`);
  }
  return lines.join("\n");
}
