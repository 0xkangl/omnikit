# OmniKit

OmniKit 是一个提供英文界面的浏览器工具箱，共有 21 个工具，涵盖文本处理、编码转换、安全与密码学、生成工具和开发参考。可在首页和工具抽屉按分组浏览，分类页的旧网址返回 HTTP 404。工具清单由 [src/libs/tools.ts](src/libs/tools.ts) 维护。

使用 Node.js 26 和 package.json 固定的 pnpm 版本。运行 make install，然后运行 make dev。本地构建使用 make build，make preview 用于查看 dist。make test 执行测试，make check 运行发布前检查，make help 列出全部命令。

Vite 在构建时生成英文 HTML，客户端接管交互。页面沿用无语言前缀的路径，例如 `/json`。旧的简体和繁体中文路径返回 HTTP 404。工具组件和算法分别位于 `src/features` 和 `src/libs`。界面文案通过 `use-intl` 从 `public/locales/en/` 按页面加载。

索引提交使用 SITE_URL 指向的已上线 sitemap。make indexnow-dry 生成 INDEXNOW.md 以供核对，make indexnow 同时提交各搜索引擎。

[Cloudflare Pages 部署与回滚](docs/deployment.md) · [项目规范](AGENTS.md) · [迁移设计](docs/specs/static-pages.md)

首页支持按工具名或用途查找。使用 ⌘ K（Windows/Linux 为 Ctrl K）进入搜索，上下键选择，Enter 打开。工具页的 Tools 入口可直接切换工具。JSON 页支持并排或上下查看输入和结果，保留 JSON5、键排序、缩进、压缩和树形查看。

导航栏右侧提供清空系统剪贴板、全屏和主题切换。剪贴板与全屏按钮按浏览器能力显示。首次可用时会显示剪贴板提示，关闭后记住选择。
