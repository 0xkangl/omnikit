# OmniKit 进度

## Done

- 2026-12-19：[SSL/TLS 选项说明](docs/specs/connection-string.md) 覆盖七种数据库的 29 个选项，可在对照表直接选择。新增 11 项测试，`make check` 通过类型检查、433 项 Vitest、4 项 IndexNow、构建和 10 项产物检查。生产预览逐项验证选中状态与说明同步，并检查明暗主题、键盘、粘贴解析、SRV 默认值和 320–390 px 窄屏布局。

- 2026-12-19：[Connection String Builder](docs/plans/2026-12-19-connection-string.md) 加入 Generators，支持七种数据库的本地生成和解析、SSL/TLS 选项、动态参数、脱敏复制及转义对照表。`make check` 通过类型检查、422 项 Vitest（含 71 项新测试）、4 项 IndexNow、构建和 10 项产物检查，核对 25 个规范页面。生产预览在 1440 px / 390 px 验证了明暗主题、编辑、错误恢复、参数增删与复制回填。

- 2026-12-09：全站“精密掌中仪器（Machined Pocket Instrument）”视觉与交互重构通过 `make check`（`tsc6` 0 错误、44 个 Vitest 测试文件 335 项测试、4 项 IndexNow 测试及 10 项静态产物与 Light/Dark 对比度校验）和 1440 px / 390 px 真实浏览器 Light/Dark 渲染验收。统一设计令牌、工具抬头（RFC 规范与本地执行说明）、首页 3×2 分组矩阵与原生 `<dialog>` 命令面板；为 Base64、URL Encoder 与 HTML Entities 增加实时双向编解码与点击复制；移除全屏按钮、剪贴板首次引导、明文保存密码、冗余存储单位选择器、旧广告/语言 Cookie 条款及 `@fontsource-variable/space-grotesk`/`@headlessui/react`/`rc-slider` 依赖（字体资源精简为 Latin Inter + JetBrains Mono 共 86 KB）；同步更新全部 26 份英文文案与 README。

- 2026-12-08：[前端审查修复](docs/plans/2026-12-08-frontend-regressions.md)通过 make check 和本地生产预览。覆盖剪贴板拒绝、存储禁用、CSV 前导零、过期 Markdown 导出、静态链接、键盘导航、主题对比度和联系邮箱。

- 2026-12-07：其余 20 个工具页、条款、隐私和 404 完成布局更新，恢复原导航与内容宽度和三个图标快捷按钮。1440 px 与 390 px 触屏模拟逐页检查通过，make check 验证 24 个规范页面与索引。

- 2026-12-07：首页工具索引、全站 Tools 切换和 JSON 工作区通过 make check。已在桌面与 390 px 触屏模拟验证搜索、格式化、复制和跨工具导航，生产构建的 21 个工具页均可打开工具抽屉。

- 2026-12-07：移除五个独立分类页，产物检查通过 24 个英文规范页面及索引。本地预览确认五个旧分类网址返回 HTTP 404，并验证首页到工具页及工具抽屉导航。
- 2026-12-07：站点改为英文单语，保留 i18n 和现有英文路径。`make check` 核验 29 个英文规范页面和索引，本地预览确认 58 个旧中文页面与 54 个旧翻译 URL 返回 HTTP 404。
- 2026-12-06：迁移为 React + Vite 静态站点。已核对页面正文、元数据和索引，通过功能与逻辑测试、类型检查及生产构建，并在本地浏览器验证 Base64 编码。

## Removed

- Text Case Converter、Regex Tester、Cron 和 HTTP Client 及其专属依赖。通过 `make check` 核验三种语言的 87 个规范页面及索引，本地预览确认 12 个旧路径均返回 HTTP 404。

- SQL 格式化工具及其专用依赖。通过 `make check` 核验三种语言的 99 个规范页面及索引，本地预览确认三个旧路径均返回 HTTP 404。

- 视觉与媒体、工作流及其下全部工具，以及存储单位换算。通过发布前检查，核验三种语言的 102 个规范页面和索引。本地预览中的 36 个退役 URL 均返回 HTTP 404。

- HD 钱包及其专用依赖。通过类型检查、测试、生产构建和产物检查，核验三种语言的 138 个规范页面与索引，确认旧页面、入口及专属翻译已移除。

- SQLite Viewer 及其运行时。通过 `make check`，核验三种语言的 162 个规范页面和索引，并确认旧路由返回 404、旧 WASM 不进入构建产物。
- Token 计数工具及其分词依赖。十种语言的构建产物共 620 个规范页面，已通过页面及索引检查。
- MI-GAN 去水印工具及 ONNX 运行时、历史语言前缀 301、Next.js 与 Vercel 专属集成。

## Open Questions

- 首次线上发布取决于 GitHub 仓库和 Cloudflare Workers 的发布凭据及生产域名绑定。操作及回滚见[部署指南](docs/deployment.md)。
