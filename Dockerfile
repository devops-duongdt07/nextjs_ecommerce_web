# syntax=docker/dockerfile:1.7

# ============ 1. DEPS ============
# Chỉ copy manifest → layer này chỉ bị rebuild khi dependencies thay đổi.
FROM node:24-alpine AS deps
ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH"
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ============ 2. BUILDER ============
FROM node:24-alpine AS builder
ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH" \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# URL giả: chỉ để src/lib/prisma.ts không throw lúc import khi Next build.
# Không hề kết nối DB và không lọt vào image cuối (stage runner không kế thừa stage này).
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
# Sinh Prisma client TRƯỚC khi build để Next trace được .prisma/client vào standalone.
RUN pnpm exec prisma generate
RUN pnpm build

# ============ 3. RUNNER ============
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# standalone không tự copy public/ và .next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# user `node` (uid 1000) có sẵn trong image node:*-alpine
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "server.js"]
