// IndexNow 提交脚本:抓取线上 sitemap.xml 解析全量 URL,逐个推送到各参与搜索引擎
// 用法:node scripts/submit-indexnow.mjs [--dry-run]
//   --dry-run 只构造并输出请求体(写入根目录 INDEXNOW.md),不发送请求
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE_URL = process.env.SITE_URL || "https://omnikit.run";
const KEY = "90949b5c2bdf4cad96c4f0acd22d09a6";
const HOST = new URL(SITE_URL).host;
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`;
const DRY_RUN = process.argv.includes("--dry-run");

// 全部参与引擎逐个提交,互为冗余(协议上引擎间会自动同步)
const ENDPOINTS = [
  "https://api.indexnow.org/indexnow",
  "https://www.bing.com/indexnow",
  "https://yandex.com/indexnow",
  "https://searchadvisor.naver.com/indexnow",
  "https://search.seznam.cz/indexnow",
  "https://indexnow.yep.com/indexnow",
];

// 1. 抓取线上 sitemap,提取 <loc>(hreflang alternates 是 <xhtml:link href> 属性,不会被误抓)
const sitemapUrl = `${SITE_URL}/sitemap.xml`;
console.log(`抓取 ${sitemapUrl} ...`);
const res = await fetch(sitemapUrl);
if (!res.ok) {
  console.error(`sitemap 抓取失败: ${res.status} ${res.statusText}`);
  process.exit(1);
}
const xml = await res.text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urlList.length === 0) {
  console.error("sitemap 中未解析到任何 <loc> URL");
  process.exit(1);
}
console.log(`解析到 ${urlList.length} 条 URL`);

// 2. 构造请求体(单次上限 1 万条,当前数量无需分片)
const body = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList };
const bodyJson = JSON.stringify(body, null, 2);

// 3. 提交(dry-run 时跳过,仅输出请求体供人工确认)
const results = [];
if (DRY_RUN) {
  console.log("\n[dry-run] 请求体如下,未发送任何请求:\n");
  console.log(bodyJson);
} else {
  for (const endpoint of ENDPOINTS) {
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(body),
      });
      results.push({ endpoint, status: `${r.status} ${r.statusText}` });
      console.log(`${endpoint} -> ${r.status} ${r.statusText}`);
    } catch (e) {
      results.push({ endpoint, status: `请求失败: ${e.message}` });
      console.error(`${endpoint} -> 请求失败: ${e.message}`);
    }
  }
}

// 4. 将端点、请求体与本次记录写入根目录 INDEXNOW.md
const now = new Date().toISOString();
const doc = `# IndexNow

OmniKit 通过 [IndexNow](https://www.indexnow.org/documentation) 协议向搜索引擎主动推送 URL。

## Key 验证

- Key:\`${KEY}\`
- Key 文件:[\`${KEY_LOCATION}\`](${KEY_LOCATION})(源文件 \`public/${KEY}.txt\`)

## 提交端点

${ENDPOINTS.map((e) => `- \`${e}\``).join("\n")}

向任一参与引擎提交后会自动同步给其他引擎,此处逐个提交互为冗余。

## 请求格式

\`\`\`bash
curl -X POST <endpoint> \\
  -H "Content-Type: application/json; charset=utf-8" \\
  -d @body.json
\`\`\`

## 使用方式

\`\`\`bash
pnpm indexnow:dry   # 只构造请求体写入本文档,不发送(开发阶段人工确认)
pnpm indexnow       # 正式提交到全部端点
\`\`\`

## 最近一次运行记录

> 本节由 \`scripts/submit-indexnow.mjs\` 每次运行自动覆写。

- 时间:${now}
- 模式:${DRY_RUN ? "dry-run(未发送请求)" : "正式提交"}
- URL 数量:${urlList.length}

${DRY_RUN ? "" : `### 各端点响应\n\n| 端点 | 状态 |\n| --- | --- |\n${results.map((r) => `| \`${r.endpoint}\` | ${r.status} |`).join("\n")}\n`}
### 请求体

\`\`\`json
${bodyJson}
\`\`\`
`;
writeFileSync(join(ROOT, "INDEXNOW.md"), doc);
console.log(`\n已写入 INDEXNOW.md(${DRY_RUN ? "dry-run 记录" : "提交记录"})`);
