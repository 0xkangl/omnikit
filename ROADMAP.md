# OmniKit 进度

## Done

- 2026-12-06：迁移为 React + Vite 静态站点。十种语言共 630 页已核对正文、元数据和索引。功能与逻辑测试、类型检查及生产构建已通过。
- 生产构建已在本地浏览器验证 Base64 编码和语言切换。

## Removed

- SQLite Viewer 及其运行时。通过 `make check`，核验三种语言的 162 个规范页面和索引，并确认旧路由返回 404、旧 WASM 不进入构建产物。
- Token 计数工具及其分词依赖。十种语言的构建产物共 620 个规范页面，已通过页面及索引检查。
- MI-GAN 去水印工具及 ONNX 运行时、HTTP 请求代理、历史语言前缀 301、Next.js 与 Vercel 专属集成。

## Open Questions

- 首次线上发布取决于 GitHub 仓库和 Cloudflare Pages 项目的配置。操作及回滚见[部署指南](docs/deployment.md)。
