@AGENTS.md

# Project: VibeCart eCommerce Web

A full-stack Next.js 16 (App Router) store. **One app is both FE and BE**: React pages in `src/app/**/page.tsx` and REST Route Handlers in `src/app/api/**/route.ts`. Data: PostgreSQL via Prisma 7. Auth: Supabase Auth (cookie sessions). There is no separate backend service.

## Tech stack

- Next.js 16.2, React 19.2, TypeScript 5, Tailwind CSS 4, lucide-react
- Prisma 7 with the `@prisma/adapter-pg` driver adapter (`pg` Pool). `schema.prisma` has **no `url`**: the CLI reads it from `prisma.config.ts`
- PostgreSQL 16 (local Docker or Supabase Postgres)
- Supabase Auth: `@supabase/ssr` and `@supabase/supabase-js`
- pnpm 11 (pinned in `packageManager`). Use pnpm, not npm or yarn
- Docker: multi-stage `Dockerfile` (node:24-alpine: deps → builder → runner) and `docker-compose.yml` (`db` + `migrate` + `app`)

## Commands

```bash
# setup
corepack enable && pnpm install

# DB (pick one): compose Postgres on :5432, or Supabase via DATABASE_URL/DIRECT_URL
docker compose up -d db
pnpm exec prisma generate          # after any schema.prisma change
pnpm exec prisma migrate deploy    # apply migrations
pnpm exec prisma migrate dev --name <name>   # create a new migration
pnpm exec prisma db seed           # prisma/seed.ts — WIPES catalog + orders, then re-inserts
pnpm exec prisma studio

# FE + BE (same process, :3000)
pnpm dev
pnpm build && pnpm start
pnpm lint                          # ESLint; there is no test suite

# admin role (needs SUPABASE_SECRET_KEY)
pnpm admin:grant <email> [role|none]

# full stack in Docker (`migrate` service runs migrate deploy → db seed, then `app` runs node server.js)
docker compose up -d --build
docker compose logs -f app
docker compose down [-v]           # -v deletes the DB volume
```

## Structure

```
prisma/schema.prisma      Category, Product(+Image/Size/Color/Detail), Order, OrderItem, CartItem, WishlistItem
prisma/migrations/        SQL migrations
prisma/seed.ts, mockData.ts
prisma.config.ts          Prisma CLI config: loads .env.local then .env; url = DIRECT_URL ?? DATABASE_URL
scripts/set-admin.ts      `pnpm admin:grant`
src/proxy.ts              Next 16 replacement for middleware.ts: refreshes the Supabase session, redirects guests away from /admin
src/app/                  pages: / , product/[id], cart, checkout, wishlist, login, forgot/reset-password,
                          auth/callback, account(/orders), admin(/users)
src/app/api/
  products, products/[id]      GET public · POST/PUT/DELETE admin
  categories, categories/[id]  GET public · POST/PUT/DELETE admin
  cart, wishlist               GET/PUT logged-in user
  orders                       POST guest or user
  admin/users, admin/users/[id] GET/POST/PATCH/DELETE admin (Supabase service role)
src/components/           UI (admin/, auth/, account/, Header, Footer, …)
src/context/              CartContext, ThemeContext
src/data/products.ts      shared Product/Category types + static CATEGORIES
src/lib/prisma.ts         Prisma singleton: always import `prisma` from here
src/lib/auth.ts           getCurrentUser, isAdmin, requireUser/requireAdmin (pages), requireUserApi/requireAdminApi (routes)
src/lib/pricing.ts        shipping fee / totals shared by UI and API
src/lib/product-mapper.ts DB row → Product type
src/lib/supabase/         client.ts (browser), server.ts (per-request), admin.ts (service role, server only), config.ts
docs/                     Docker learning notes (Vietnamese)
```

## Conventions and gotchas

- **Auth checks**: in route handlers, start with `const denied = await requireAdminApi(); if (denied) return denied;` (or `requireUserApi`). `proxy.ts` is only an optimistic first check; the real protection is in `src/lib/auth.ts`. Use `getUser()`, never `getSession()`, for authorization.
- **Admin role** = Supabase `app_metadata.role === "admin"`. It is not stored in the Prisma DB. After a role change the user must log in again.
- **User ids** in `Order.userId`, `CartItem.userId` and `WishlistItem.userId` are Supabase Auth ids (strings). There is no User table.
- **Prices**: the server is the source of truth. `/api/orders` recomputes totals from DB prices using `src/lib/pricing.ts` and ignores the client's `totalAmount`. Keep UI and server logic in that one file (free shipping uses `>` the threshold, not `>=`).
- **Cart and wishlist**: guests use `localStorage`, logged-in users use the DB. At login the server data wins.
- `CartItem.variantKey` = `"size::color"`, so the unique constraint works when size or color is null.
- `src/lib/supabase/server.ts` creates a new client per request. Never cache or share it. `admin.ts` uses `SUPABASE_SECRET_KEY` and must never be imported into client code.
- `normalizeSupabaseUrl` strips a pasted `/rest/v1/` suffix from the Supabase URL.
- Remote images are allowed only from `images.unsplash.com` (`next.config.ts`).
- Code comments and user-facing messages are in **Vietnamese**. Keep that style.

## Environment (.env.local / .env, git-ignored)

- `DATABASE_URL`: runtime DB (Supabase: transaction pooler :6543)
- `DIRECT_URL`: Prisma CLI (Supabase: session pooler :5432). URL-encode `@` in passwords as `%40`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`: required
- `SUPABASE_URL`, `SUPABASE_SECRET_KEY`: server only, for /admin/users and `admin:grant`

Docker notes: `docker-compose.yml` does not pass `SUPABASE_SECRET_KEY` to the app, so admin user management fails in Docker. The `migrate` service (Dockerfile `builder` stage) re-seeds the DB on every `up`. The final `runner` image is standalone output only: no pnpm/npm/Prisma CLI, runs as user `node`.
