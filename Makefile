.DEFAULT_GOAL := help
.PHONY: help install dev preview test typecheck build check deploy indexnow indexnow-dry

help: ## 显示可用命令
	@awk 'BEGIN {FS = ":.*## "} /^[a-z-]+:.*## / {printf "  %-16s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## 从锁文件安装依赖
	pnpm install --frozen-lockfile

dev: ## 启动开发服务器
	pnpm dev

preview: ## 预览已构建的静态站点
	pnpm preview

test: ## 执行逻辑与交互测试
	pnpm test

typecheck: ## 检查 TypeScript 类型
	pnpm typecheck

build: ## 生成静态站点和索引
	pnpm build

check: typecheck test build ## 检查代码、测试、生产构建及产物
	node --test tests/static-artifacts.test.mjs

deploy: ## 将已验证的 dist 上传到生产 Pages 项目
	@test -n "$$CLOUDFLARE_PAGES_PROJECT" || { echo 'Set CLOUDFLARE_PAGES_PROJECT'; exit 1; }
	pnpm dlx wrangler@4 pages deploy dist --project-name="$$CLOUDFLARE_PAGES_PROJECT" --branch=main

indexnow: ## 从线上 sitemap 读取 URL 并提交
	node scripts/submit-indexnow.mjs

indexnow-dry: ## 从线上 sitemap 生成报告
	node scripts/submit-indexnow.mjs --dry-run
