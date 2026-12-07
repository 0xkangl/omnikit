# Cloudflare Pages 发布

在 Cloudflare 创建 Direct Upload 类型的 Pages 项目，生产分支设为 main。域名须与构建时的 SITE_URL 一致。项目由 GitHub Actions 构建，Pages 只接收 dist 中的静态文件。

在 GitHub 仓库的 Settings → Secrets and variables → Actions 中设置以下值。

| 名称 | 位置 | 用途 |
|---|---|---|
| CLOUDFLARE_ACCOUNT_ID | Secrets | 目标账户 ID |
| CLOUDFLARE_API_TOKEN | Secrets | 目标账户的 Cloudflare Pages Edit 令牌 |
| CLOUDFLARE_PAGES_PROJECT | Variables | Pages 项目名 |
| SITE_URL | Variables | 公开站点地址，默认 https://omnikit.run |

Pull request 执行安装、类型检查、测试和构建。推送到 main 或在 main 手动运行工作流后，检查通过的同一份 dist 上传至 Pages。手动发布可在设置同名环境变量后运行 make install、make check 和 make deploy。IndexNow 提交由 make indexnow 单独触发。

发布后直达 `/json`，刷新并试用工具。核对 `/sitemap.xml`、`/robots.txt`、`/llms.txt`、IndexNow 密钥文件及英文规范 URL。访问 `/zh-hans`、`/zh-hant`、`/zh-hans/json`、`/zh-hant/json` 以及已退役的 `/watermark-remover` 和 `/text-processing`，确认均返回 HTTP 404。需要回滚时，在 Pages 项目的 Deployments 中选择上一条已验证的生产部署，执行 Rollback，再复核上述入口。

[Cloudflare Direct Upload 与持续集成](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) · [Pages 回滚](https://developers.cloudflare.com/pages/configuration/rollbacks/)
