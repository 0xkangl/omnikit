# OmniKit

OmniKit 是一个提供英文界面的浏览器工具箱，共有 21 个工具，涵盖文本处理、编码转换、安全与密码学、生成工具和开发参考。可在首页和工具抽屉按分组浏览，分类页的旧网址返回 HTTP 404。工具清单由 [src/libs/tools.ts](src/libs/tools.ts) 维护。

使用 Node.js 26 和 package.json 固定的 pnpm 版本。运行 make install，然后运行 make dev。本地构建使用 make build，make preview 用于查看 dist。make test 执行测试，make check 运行发布前检查，make help 列出全部命令。

Vite 在构建时生成英文 HTML，客户端接管交互。页面沿用无语言前缀的路径，例如 `/json`。旧的简体和繁体中文路径返回 HTTP 404。工具组件和算法分别位于 `src/features` 和 `src/libs`。界面文案通过 `use-intl` 从 `public/locales/en/` 按页面加载。

索引提交使用 SITE_URL 指向的已上线 sitemap。make indexnow-dry 生成 INDEXNOW.md 以供核对，make indexnow 同时提交各搜索引擎。

[Cloudflare Workers 部署与回滚](docs/deployment.md) · [项目规范](AGENTS.md) · [迁移设计](docs/specs/static-pages.md)

首页支持按工具名或用途查找。使用 ⌘ K（Windows/Linux 为 Ctrl K）进入搜索，上下键选择，Enter 打开。工具页的 Tools 入口可直接切换工具。JSON 页支持并排或上下查看输入和结果，保留 JSON5、键排序、缩进、压缩和树形查看。

导航栏右侧提供清空系统剪贴板、全屏和主题切换。剪贴板与全屏按钮按浏览器能力显示。首次可用时会显示剪贴板提示，关闭后记住选择。

CSV 转 JSON 默认保留原始字符串，包括邮编等字段的前导零；需要数字和布尔值时可启用类型推断。差异补丁沿用当前比较选项。Markdown 的 Tab 与 Shift+Tab 可直接移出编辑区，大文档需渲染当前版本后才能复制 HTML 或导出 PNG。

密码生成器仅在点击 “Save to this browser” 后将密码保存在当前浏览器。共享设备上的其他使用者可以查看这些密码。可在 Saved Passwords 中删除记录。隐私及条款问题可联系 [contact@omnikit.run](mailto:contact@omnikit.run)。
