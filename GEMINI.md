# Project Context: ShopPulse-AI (Full-Stack SaaS & AI Application)

## 1. Project Overview & Goal
- **Project Name**: `shoppulse-ai`
- **Core Purpose**: An AI-powered e-commerce SaaS tool (Shopify product SEO diagnostics & RAG customer support knowledge base) built as a production-ready full-stack portfolio project.
- **Package Manager**: `pnpm` only — always use `pnpm` / `pnpm dlx` (never mix `npm` or `yarn`).

---

## 2. Tech Stack & Architecture
- **Framework**: Next.js 16 (App Router, `src/` directory, Turbopack, `cacheComponents: true`, `partialPrefetching: true`) + React 19
- **Language**: TypeScript (`strict: true`, forbid `any`)
- **Styling & UI**: Tailwind CSS v4 (`@tailwindcss/turbopack`, CSS variable theme in `src/app/globals.css`) + shadcn/ui (`base-nova` preset built on `@base-ui/react`, Lucide icons, Geist font) + `sonner` + `next-themes`
- **Database & ORM**: PostgreSQL on Supabase (with `pgvector` extension) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Authentication**: Auth.js (NextAuth v5) with GitHub / Google OAuth + `/dashboard` route protection
- **Payments**: Stripe (Checkout Sessions + Webhooks with idempotency)
- **AI & RAG**: Vercel AI SDK (`ai`, `@ai-sdk/openai`, DeepSeek/OpenAI models), `streamObject` + Zod, `useChat`, Jina Reader / Cheerio for web scraping
- **Infrastructure & Ops**: Upstash Redis (rate limiting & caching), Sentry (error monitoring), Vercel (deployment)

---

## 3. Directory Structure & Naming Conventions
Path alias `@/*` maps to `./src/*`. Do not use deep relative imports (e.g., `../../../`).

```text
src/
├── app/                  # App Router pages, layouts, loading/error states, and API Route Handlers (e.g., /api/auth, /api/webhooks/stripe)
├── components/
│   ├── ui/               # shadcn/ui primitives (managed via `pnpm dlx shadcn@latest add`, no business logic)
│   └── shared/           # Reusable cross-page business & layout components
├── db/
│   ├── index.ts          # Singleton Drizzle DB connection instance
│   └── schema.ts         # Drizzle PostgreSQL schema (users, generations, documents, document_chunks, etc.)
├── actions/              # Next.js Server Actions for internal mutations, form submissions & auth-checked data writes
└── lib/
    ├── auth.ts           # Auth.js v5 configuration & callbacks
    ├── ai.ts             # AI SDK provider & prompt utilities
    ├── stripe.ts         # Stripe client & helpers
    ├── env.ts            # Centralized environment variable validation & exports
    └── utils.ts          # Shared helper functions (`cn`, etc.)
```

- **Local Components**: Place route-private components in a colocated `_components/` folder under the route directory; promote to `src/components/shared/` only when reused across routes.
- **Naming**:
  - Directories & files: `kebab-case` (e.g., `product-card.tsx`, `create-order.ts`)
  - React components, TypeScript types & interfaces: `PascalCase`
  - Variables & functions: `camelCase`

---

## 4. Strict Coding & Architecture Rules

### 4.1 Next.js 16 & React 19
- **RSC First**: Default to React Server Components (RSC). Only add `"use client"` when React hooks (`useState`, `useChat`, `useOptimistic`), event listeners (`onClick`), or browser APIs are strictly required, and push client boundaries down to leaf components.
- **Async Dynamic APIs**: In Next.js 16, `params`, `searchParams`, `cookies()`, and `headers()` are async and MUST be awaited.
- **Cache Components & Streaming**: `cacheComponents: true` is enabled in `next.config.ts`. Wrap dynamic data reads in `<Suspense>` with a `<Skeleton />` fallback, and manage caching explicitly with `"use cache"`, `cacheTag`, `updateTag`, or `revalidatePath`.
- **Verify Next.js 16 APIs**: Before using version-sensitive APIs (such as middleware/proxy conventions or caching APIs), check `node_modules/next/dist/docs/` (per `AGENTS.md`).

### 4.2 TypeScript
- Enforce `strict: true`; never use `any` (use `unknown` and narrow with type guards or Zod schemas).
- Use `import type { ... }` for type-only imports.
- Derive database entity types from Drizzle `$inferSelect` / `$inferInsert` rather than duplicating interfaces.
- Annotate explicit parameter and return types on exported and async functions.

### 4.3 UI & Styling (Tailwind v4 + shadcn/ui `base-nova`)
- Reuse primitives in `src/components/ui/`; add new components via `pnpm dlx shadcn@latest add <component>`.
- **Base UI (`@base-ui/react`), NOT Radix**: This project uses shadcn's `base-nova` preset powered by `@base-ui/react`. Follow Base UI composition APIs (e.g., `render` prop instead of Radix's `asChild`).
- Merge classes with `cn()`. Prefer semantic CSS tokens (`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`) over hardcoded colors so light/dark themes stay intact.
- Provide clear Loading (`Skeleton`), Empty, and Error (`sonner` `toast`) states for async actions and list views.

### 4.4 Server Actions (`src/actions/`) vs. Route Handlers (`src/app/api/`)
- Use **Server Actions** in `src/actions/` (each file starting with `"use server"`) for internal CRUD operations and mutations.
- Use **Route Handlers** in `src/app/api/` **only** for external webhooks (Stripe), Auth.js endpoints, and streaming AI endpoints.
- **Validation & Auth**: Always validate inputs with Zod and verify the user session via `auth()` at the start of every user-scoped Server Action. Never trust client-supplied user IDs or payloads.
- **Unified Return Type**: Return structured results for expected business errors instead of throwing raw database exceptions to the client:
  ```ts
  export type ActionResult<T = void> =
    | { success: true; data: T }
    | { success: false; error: string };
  ```
- Trigger `revalidatePath` or `updateTag` after mutating data.

### 4.5 Database, Credits & Transactions (`src/db/`)
- **Server Isolation**: Never import `src/db/` or server-only clients/secrets inside `"use client"` components.
- **Credits Model**: The `users` table must maintain an integer `credits` column; new OAuth users receive **20 free credits** upon first sign-in.
- **Transactional Integrity & Idempotency**: Credit deductions and Stripe webhook credit top-ups MUST run inside Drizzle transactions (`db.transaction`) and enforce idempotency (tracking Stripe `event_id` to prevent duplicate grants).
- Use Drizzle ORM parameterized queries everywhere to prevent SQL injection.

### 4.6 Security & Environment Variables
- Never prefix secret keys (DB URL, AI API keys, Auth/Stripe secrets) with `NEXT_PUBLIC_`, and never hardcode or commit them (use `.env.local`).
- Centralize environment variable parsing/validation in `src/lib/` instead of scattering `process.env.XXX!` across business logic.

---

## 5. Phased Implementation Roadmap

Update `[ ]` to `[x]` when a milestone is completed and verified.

### Phase 1: Full-Stack Foundation & Billing (Week 1)
- [x] **Day 1**: Next.js 16 + Tailwind v4 + shadcn/ui (`base-nova`) setup & folder structure (`pnpm`)
- [x] **Day 2**: Supabase PostgreSQL connection + Drizzle ORM schema (`users`, `generations`) + `drizzle-kit push`
- [ ] **Day 3**: Auth.js v5 (GitHub/Google OAuth) + auto-create user with 20 free credits on first login + `/dashboard` route protection
- [ ] **Day 4**: Server Actions CRUD (store profiles & generation history) + Optimistic UI (`useOptimistic`)
- [ ] **Day 5-6**: Stripe Checkout integration + `/api/webhooks/stripe` signature verification & idempotent credit top-up

### Phase 2: AI Engineering & RAG (Week 2)
- [ ] **Day 8**: Vercel AI SDK streaming chat (`useChat`)
- [ ] **Day 9**: Shopify URL scraper + `streamObject` with Zod schema for structured SEO diagnostic cards
- [ ] **Day 10-11**: Supabase `pgvector` setup + text chunking/embedding + RAG top-3 cosine similarity Q&A
- [ ] **Day 12**: Upstash Redis IP rate-limiting + Sentry integration
- [ ] **Day 13-14**: Vercel production deployment & verification

### Phase 3 & 4: Backend Architecture & Cross-Platform (Weeks 3-4)
- [ ] **Week 3**: NestJS architecture patterns (DI, Guards, Interceptors, Pipes), Redis caching strategies, Web security
- [ ] **Week 4**: React Native (Expo Router + NativeWind + FlashList) mobile extension

---

## 6. Agent Execution & Verification Rules
When asked to implement a specific Day or feature:
1. **Inspect First**: Check existing files in `src/` and `package.json` before generating code to match installed package versions, conventions, and types.
2. **Exact Commands**: Provide exact `pnpm add` / `pnpm add -D` / `pnpm dlx` commands whenever new dependencies are needed.
3. **Production-Ready Code**: Keep code modular, strongly typed, and free of placeholder `TODO`s.
4. **Pre-Completion Checks**: After implementing features or structural changes, verify zero errors with:
   - `pnpm exec tsc --noEmit` (type check)
   - `pnpm lint` (ESLint)
   - `pnpm build` (when routes, Next.js config, or build-affecting files change)
5. **Track Progress**: Once a roadmap Day is completed and verified, update its checkbox in Section 5 from `[ ]` to `[x]`.
