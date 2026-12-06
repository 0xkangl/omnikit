import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const site = "https://example.invalid";
const key = "90949b5c2bdf4cad96c4f0acd22d09a6";
const endpoints = ["api.indexnow.org", "www.bing.com", "yandex.com", "searchadvisor.naver.com",
  "search.seznam.cz", "indexnow.yep.com"].map(host => "https://" + host + "/indexnow");

for (const mode of ["dry-run", "submit", "empty", "unavailable"]) {
  test("IndexNow " + mode, t => {
    const root = mkdtempSync(path.join(tmpdir(), "omnikit-indexnow-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const source = new URL("../scripts/submit-indexnow.mjs", import.meta.url);
    assert.ok(existsSync(source), "missing scripts/submit-indexnow.mjs");
    cpSync(new URL("../scripts/", import.meta.url), path.join(root, "scripts"), { recursive: true });
    const preload = path.join(root, "fetch.mjs");
    writeFileSync(preload, `
      import { appendFileSync } from "node:fs";
      globalThis.fetch = async (url, init = {}) => {
        appendFileSync("calls", JSON.stringify({ url: String(url), ...init }) + "\\n");
        if (String(url) === "${site}/sitemap.xml") {
          return new Response(${JSON.stringify(mode === "empty" ? "<urlset/>" :
            '<urlset><url><loc>' + site + '/json</loc><xhtml:link href="' + site + '/zh-hans/json"/></url></urlset>')},
            { status: ${mode === "unavailable" ? 503 : 200} });
        }
        if (String(url) === "${endpoints[0]}") throw new Error("offline");
        return new Response(null, { status: 202 });
      };
    `);
    const result = spawnSync(process.execPath, ["--import", preload, "scripts/submit-indexnow.mjs",
      ...(mode === "dry-run" ? ["--dry-run"] : [])], {
      cwd: root, env: { ...process.env, SITE_URL: site }, encoding: "utf8", timeout: 10000,
    });
    const calls = readFileSync(path.join(root, "calls"), "utf8").trim().split("\n").map(line => JSON.parse(line));
    assert.equal(calls.shift().url, site + "/sitemap.xml");
    const report = path.join(root, "INDEXNOW.md");
    if (mode === "empty" || mode === "unavailable") {
      assert.equal(result.status, 1);
      assert.deepEqual(calls, []);
      assert.equal(existsSync(report), false);
      return;
    }
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(calls.map(call => call.url).sort(), mode === "submit" ? [...endpoints].sort() : []);
    const body = { host: "example.invalid", key, keyLocation: site + "/" + key + ".txt", urlList: [site + "/json"] };
    for (const call of calls) {
      assert.equal(call.method, "POST");
      assert.deepEqual(JSON.parse(call.body), body);
    }
    const markdown = readFileSync(report, "utf8");
    assert.deepEqual(JSON.parse(markdown.match(/\x60{3}json\s*([\s\S]*?)\x60{3}/)[1]), body);
    if (mode === "submit") assert.match(markdown, /offline/);
  });
}
