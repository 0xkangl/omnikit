# OmniKit

OmniKit 是一个提供英语、简体中文和繁体中文的浏览器工具箱，涵盖文本处理、编码转换、安全与密码学、生成工具和开发参考。工具清单由 [src/libs/tools.ts](src/libs/tools.ts) 维护。HTTP Client 直接访问用户指定的地址，目标站点的 CORS 规则决定浏览器能否读取响应。

使用 Node.js 26 和 package.json 固定的 pnpm 版本。运行 make install，然后运行 make dev。本地构建使用 make build，make preview 用于查看 dist。make test 执行测试，make check 运行发布前检查，make help 列出全部命令。

React 页面由 Vite 在构建时生成各语言 HTML。客户端接管交互，页面使用没有语言前缀的英文路径以及带语言前缀的翻译路径。工具组件、算法和翻译分别位于 src/features、src/libs 和 public/locales。

索引提交使用 SITE_URL 指向的已上线 sitemap。make indexnow-dry 生成 INDEXNOW.md 以供核对，make indexnow 同时提交各搜索引擎。

[Cloudflare Pages 部署与回滚](docs/deployment.md) · [项目规范](AGENTS.md) · [迁移设计](docs/specs/static-pages.md)
