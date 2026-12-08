# IndexNow

OmniKit 通过 [IndexNow](https://www.indexnow.org/documentation) 协议向搜索引擎主动推送 URL。

## Key 验证

- Key:`90949b5c2bdf4cad96c4f0acd22d09a6`
- Key 文件:[`https://omnikit.run/90949b5c2bdf4cad96c4f0acd22d09a6.txt`](https://omnikit.run/90949b5c2bdf4cad96c4f0acd22d09a6.txt)(源文件 `public/90949b5c2bdf4cad96c4f0acd22d09a6.txt`)

## 提交端点

- `https://api.indexnow.org/indexnow`
- `https://www.bing.com/indexnow`
- `https://yandex.com/indexnow`
- `https://searchadvisor.naver.com/indexnow`
- `https://search.seznam.cz/indexnow`
- `https://indexnow.yep.com/indexnow`

向任一参与引擎提交后会自动同步给其他引擎,此处逐个提交互为冗余。

## 请求格式

```bash
curl -X POST <endpoint> \
  -H "Content-Type: application/json; charset=utf-8" \
  -d @body.json
```

## 使用方式

```bash
pnpm indexnow:dry   # 只构造请求体写入本文档,不发送(开发阶段人工确认)
pnpm indexnow       # 正式提交到全部端点
```

## 最近一次运行记录

> 本节由 `scripts/submit-indexnow.mjs` 每次运行自动覆写。

- 时间:2026-12-08T07:59:04.189Z
- 模式:正式提交
- URL 数量:24

### 各端点响应

| 端点 | 状态 |
| --- | --- |
| `https://api.indexnow.org/indexnow` | 200  |
| `https://www.bing.com/indexnow` | 200  |
| `https://yandex.com/indexnow` | 202 Accepted |
| `https://searchadvisor.naver.com/indexnow` | 200  |
| `https://search.seznam.cz/indexnow` | 200  |
| `https://indexnow.yep.com/indexnow` | 200  |

### 请求体

```json
{
  "host": "omnikit.run",
  "key": "90949b5c2bdf4cad96c4f0acd22d09a6",
  "keyLocation": "https://omnikit.run/90949b5c2bdf4cad96c4f0acd22d09a6.txt",
  "urlList": [
    "https://omnikit.run",
    "https://omnikit.run/json",
    "https://omnikit.run/base64",
    "https://omnikit.run/jwt",
    "https://omnikit.run/uuid",
    "https://omnikit.run/hashing",
    "https://omnikit.run/urlencoder",
    "https://omnikit.run/unixtime",
    "https://omnikit.run/diff",
    "https://omnikit.run/folder-diff",
    "https://omnikit.run/password",
    "https://omnikit.run/sshkey",
    "https://omnikit.run/markdown",
    "https://omnikit.run/qrcode",
    "https://omnikit.run/csv",
    "https://omnikit.run/cipher",
    "https://omnikit.run/numbase",
    "https://omnikit.run/checksum",
    "https://omnikit.run/httpstatus",
    "https://omnikit.run/yaml",
    "https://omnikit.run/htmlcode",
    "https://omnikit.run/ascii",
    "https://omnikit.run/tnc/terms",
    "https://omnikit.run/tnc/privacy"
  ]
}
```
