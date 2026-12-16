# Multi-stage build:
#   deps    → cài node_modules theo lockfile
#   builder → prisma generate + next build (output: "standalone")
#             Stage này còn đủ pnpm + Prisma CLI, docker-compose dùng nó (target: builder)
#             cho service `migrate` chạy migrate deploy + db seed.
#   runner  → image cuối: chỉ có node + bản build standalone, không có npm/pnpm/corepack
#             (các công cụ này kéo theo tar/undici có lỗ hổng mà Trivy báo HIGH), chạy bằng user `node`.

# ───────────────────────────── deps ─────────────────────────────
FROM node:24-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm config set fetch-timeout 600000 && pnpm install --frozen-lockfile

# ──────────────────────────── builder ───────────────────────────
FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Biến NEXT_PUBLIC_* được nhúng vào bundle lúc build, nên phải có ở đây.
# Có thể ghi đè bằng --build-arg; giá trị mặc định giữ như trước.
ARG NEXT_PUBLIC_SUPABASE_URL="https://mxrjxhgidogoozrumqqg.supabase.co"
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="sb_publishable_7Q33u13zzB4rgm4d-PnYWw_8GI89hmc"
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY \
    DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres" \
    NEXT_TELEMETRY_DISABLED=1

RUN pnpm exec prisma generate
RUN pnpm build

# ──────────────────────────── runner ────────────────────────────
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres"

# Gỡ các package manager đi kèm base image: lúc chạy chỉ cần `node server.js`
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg

# server.js không tự phục vụ public/ và .next/static: phải copy vào cạnh nó
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

USER node
EXPOSE 3000
CMD ["node", "server.js"]
