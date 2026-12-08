# omnikit

Keep code, contracts and conventions in this single-repository project.

## Web application

React、TypeScript、Vite、pnpm。生产站点为 Cloudflare Workers 静态文件，发布流程见[部署指南](docs/deployment.md)。

## Development Workflow

Follow global engineering guidelines within user and project requirements.

- Implement clear, reversible changes directly. Verify the outcome.
- Update the spec before material changes to behavior, contracts, architecture, data handling or migrations.
- Seek review when required or when a consequential decision remains open. Carry approvals forward.
- Consult [WORKFLOW.md](./WORKFLOW.md) for specs, contracts, plans or TDD. When dependencies, sequencing or acceptance checks warrant a plan, write it in `docs/plans/` and link any governing spec.

## Specifications & Contracts

Store governing contracts and conventions directly under `docs/`. Link each here by relative path, including API schemas, error codes, response envelopes, retries, authentication and domain contracts.

<!-- Add links here. -->

Fix contract violations or agree on a contract change first. Feature designs in `docs/specs/` capture intent and need no index entry. Verify current behavior against code and flag stale designs. Create directories with their first document.

### Convention Documents

Use `code-conventions` when available. Otherwise follow project guidance unless the host requires the skill.

Define settled terms in [CONTEXT.md](./CONTEXT.md). For domain-driven designs, document bounded contexts, aggregate roots, their invariants and interfaces between contexts.

## Build & Verification

运行 `make help` 查看入口。安装使用 `make install`，发布前执行 `make check`。测试范围为功能与逻辑，产物检查验证英文页面、路由与静态索引。界面文案由 `use-intl` 读取 `public/locales/en/`。

## Progress Tracking

Consult [ROADMAP.md](./ROADMAP.md) when planning or resuming tracked work or when sequencing or blockers matter. Update tracked status and decisions. Keep implemented work **In Progress** until verified, record verification in **Done**, and put uncertainties in **Open Questions**. Routine untracked edits and read-only work need no entry.

Document current usage in [README.md](./README.md).
