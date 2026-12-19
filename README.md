# OmniKit

OmniKit 是一个提供英文界面的浏览器本地开发者工具箱，采用“精密掌中仪器（Machined Pocket Instrument）”工作台设计，共有 22 个工具，涵盖文本处理、编码转换、安全与密码学、生成工具和开发参考。全部 22 个工具均在浏览器本地执行，零网络 I/O；首页以紧凑的分组矩阵索引工具，分类页的旧网址返回 HTTP 404。工具清单由 [src/libs/tools.ts](src/libs/tools.ts) 维护。

使用 Node.js 26 和 `package.json` 固定的 pnpm 版本。运行 `make install`，然后运行 `make dev`。本地构建使用 `make build`，`make preview` 用于查看 `dist`。`make test` 执行测试，`make check` 运行发布前检查，`make help` 列出全部命令。

Vite 在构建时生成英文 HTML，客户端接管交互。页面沿用无语言前缀的路径，例如 `/json`。旧的简体和繁体中文路径返回 HTTP 404。工具组件和算法分别位于 `src/features` 和 `src/libs`。界面文案通过 `use-intl` 从 `public/locales/en/` 按页面加载。

索引提交使用 `SITE_URL` 指向的已上线 sitemap。`make indexnow-dry` 生成 `INDEXNOW.md` 以供核对，`make indexnow` 同时提交各搜索引擎。

[Cloudflare Workers 部署与回滚](docs/deployment.md) · [项目规范](AGENTS.md) · [迁移设计](docs/specs/static-pages.md)

[产品导航](docs/specs/product-navigation.md)在菜单、首页卡片和其他页面的页脚列出产品。首页页脚只保留版权、条款、隐私和邮箱。首页搜索与命令面板将产品单独分组，跨站链接不传递输入。CSV、连接字符串和 HTTP 状态码页提供后续任务入口。

首页支持按工具名、格式或关键词查找，并展示每个工具的示例预览。使用 `/` 或 `⌘K`（Windows/Linux 为 `Ctrl+K`）快速聚焦搜索或打开全站原生 `<dialog>` 命令面板，上下键选择，`Enter` 打开。工具页顶部工具栏提供常用工具直达、命令面板切换、清空系统剪贴板（按浏览器能力显示）与主题切换（通过 `okrun:th` Cookie 持久化，不再保留全屏按钮或首次访问剪贴板引导弹窗）。

JSON 页支持并排或上下查看输入与结果，保留 JSON5、键排序、缩进、压缩和树形查看；Base64、URL Encoder 与 HTML Entities 均支持实时双向编解码（HTML Entities 同时提供可点击复制的 8 类字符实体参考表）。

CSV ↔ JSON 默认保留原始字符串（包括邮编等字段的前导零），需要数字和布尔值时可启用类型推断。差异补丁沿用当前比较选项。Markdown 的 `Tab` 与 `Shift+Tab` 可直接移出编辑区，默认屏蔽远程图片，大文档需先渲染当前版本再复制 HTML 或导出 PNG。

[Connection String Builder](docs/specs/connection-string.md)（`/connection-string`）支持 PostgreSQL、MySQL、MariaDB、MongoDB、Redis、SQL Server 和 ClickHouse。输入原始凭据并按数据库选择 SSL/TLS。选择器下方显示当前模式的含义与适用场景，展开 Compare SSL/TLS options 可对比并直接选择模式。可按行增删参数，或粘贴单主机 URI / JDBC URL 并点击 Parse 回填。粘贴区默认遮盖整串原文，可用输入框右侧的眼睛按钮独立显示或隐藏。工作台下方的 Escaping reference 默认折叠，展开后可查看当前数据库的转义对照表。完整复制包含凭据，脱敏复制遮盖密码和扩展参数值，保留用户名、地址及库名。仅做本地格式处理，不保存输入或尝试连接。

Password Generator 使用 Web Crypto CSPRNG 生成随机或易记密码并内置 zxcvbn 本地强度分析，不再提供明文浏览器持久化保存（`localStorage` 不写入任何密码）。隐私及条款问题可联系 [contact@omnikit.run](mailto:contact@omnikit.run)。
