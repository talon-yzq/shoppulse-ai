# ShopPulse AI

面向 Shopify 电商场景的全栈 AI SaaS 应用，提供商品 SEO 结构化诊断、RAG 客服知识库与积分计费体系。

## Tech Stack

- **Framework**: Next.js 16（App Router / Turbopack / `cacheComponents` / `src/proxy.ts`）+ React 19
- **Language & Validation**: TypeScript（`strict: true`）+ Zod v4
- **UI & Styling**: Tailwind CSS v4 + shadcn/ui（`base-nova` / `@base-ui/react`）+ `next-themes` + `sonner`
- **Database & ORM**: Supabase PostgreSQL（`pgvector`）+ Drizzle ORM
- **Auth & Billing**: Auth.js v5（GitHub / Google OAuth）+ Stripe（Checkout & Webhooks）
- **AI & Ops**: Vercel AI SDK + Upstash Redis + Sentry + Vercel

## Features & Engineering Highlights

- **OAuth 认证与双层鉴权**：支持 GitHub / Google 登录与同邮箱账号关联（`users` 1:N `accounts`），新用户首次登录自动赠送 **20 免费积分**；结合 Next.js 16 `src/proxy.ts` 路由拦截与服务端 `getCurrentUser()` 实时查库，确保会话与余额一致。
- **端到端类型安全 CRUD & 乐观更新**：基于 Server Actions、前后端共享 Zod Schema、统一 `ActionResult<T>` 及归属权防越权（IDOR）实现店铺档案与生成历史管理；结合 React 19 `useOptimistic` + `useTransition` 实现即时响应与失败自动回滚。
- **Stripe 积分支付与幂等计费**：支持 Stripe Checkout 购买积分套餐与 `/api/webhooks/stripe` 签名校验，通过 `event_id` 唯一约束与 Drizzle 事务保证充值幂等、不重复发币。
- **AI SEO 诊断与 RAG 知识库**：基于 Vercel AI SDK 流式输出与 Zod 结构化生成提供 Shopify 商品页 SEO 诊断，结合 Supabase `pgvector` 向量检索实现门店客服问答。

## Quick Start

```bash
pnpm install
cp .env.example .env.local   # 配置 Supabase / OAuth / Stripe 环境变量
pnpm db:push                 # 同步 Drizzle Schema 到 Supabase
pnpm dev                     # 启动 http://localhost:3000
```

常用校验：`pnpm exec tsc --noEmit` · `pnpm lint` · `pnpm build`

## Status

- [x] Next.js 16 + Tailwind v4 + shadcn/ui 基础架构与深浅色主题
- [x] Supabase PostgreSQL + Drizzle ORM 数据层与环境变量校验
- [x] Auth.js v5（GitHub / Google OAuth）、20 初始积分与 `/dashboard` 路由保护
- [x] Server Actions CRUD（店铺档案 & 生成历史）与 `useOptimistic` 乐观更新
- [ ] Stripe Checkout 积分购买与 `/api/webhooks/stripe` 幂等充值
- [ ] Vercel AI SDK 流式对话、Shopify 商品页 SEO 结构化诊断与 `pgvector` RAG 问答
- [ ] Upstash Redis 限流、Sentry 监控与 Vercel 生产部署
