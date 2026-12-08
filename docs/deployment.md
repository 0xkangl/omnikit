# Cloudflare Workers 发布

OmniKit 将构建生成的 `dist/` 发布到名为 `omnikit-run` 的 Worker。Wrangler 从仓库根目录读取 `wrangler.jsonc`。首次发布前，确认目标账户已启用 workers.dev 子域，且同名 Worker 可用于本站。首次部署会创建 Worker，以后发布会更新它。

## 发布入口

在 GitHub 仓库的 Settings → Secrets and variables → Actions 中配置以下值。

| 名称 | 位置 | 用途 |
|---|---|---|
| CLOUDFLARE_ACCOUNT_ID | Secrets | 目标 Cloudflare 账户 ID |
| CLOUDFLARE_API_TOKEN | Secrets | 限定到目标账户，授予 Workers Scripts Write 权限 |
| SITE_URL | Variables | 用于生成 canonical 和 sitemap，默认为 https://omnikit.run |

Pull request 运行 `make check`。推送到 main 或在 main 手动触发工作流时，CI 核对当前提交仍是 main 最新提交，然后通过 `make deploy` 发布已验证的同一份产物。只有部署步骤读取 Cloudflare 凭据。本地发布时，在仓库根目录设置上表环境变量，依次运行 `make install`、`make check` 和 `make deploy`。仅预检可在构建后运行 `pnpm dlx wrangler@4.171.0 deploy --dry-run`。IndexNow 由 `make indexnow` 单独触发。

## 首次切换域名

先在 Wrangler 输出的 workers.dev 地址验收。直接访问并刷新 `/json`，试用工具，检查 `/sitemap.xml`、`/robots.txt`、`/llms.txt` 和 IndexNow 密钥文件。访问旧路径 `/zh-hans/json`、`/zh-hant/json`、`/watermark-remover`、`/text-processing` 及不存在的资源，确认 HTTP 404。检查静态脚本的 Cache-Control 和页面的 Content-Security-Policy。

验收通过后，将生产域名作为 Worker 的 Custom Domain 绑定。若域名已由 Pages 使用，先记录原绑定和 DNS 配置，在切换窗口解除冲突的绑定与记录，再绑定 Worker，并在生产域名复核上述入口。保留原 Pages 部署，直至切换验证完成。

## 回滚

已有可用 Worker 版本时，运行 `pnpm dlx wrangler@4.171.0 deployments list` 找到上一条验证通过的版本 ID，然后运行 `pnpm dlx wrangler@4.171.0 rollback <VERSION_ID>` 并复核生产入口。如果首次从 Pages 切流后需要恢复，解除 Worker 的生产域名绑定，按切换前的记录恢复 Pages 自定义域名和 DNS。

[Workers 静态站点迁移](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/) · [自定义域名](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Workers 回滚](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/)
