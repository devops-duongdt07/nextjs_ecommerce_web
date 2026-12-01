FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm config set fetch-timeout 600000 && pnpm install --frozen-lockfile
COPY . .
ENV DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres"
ENV NEXT_PUBLIC_SUPABASE_URL="https://mxrjxhgidogoozrumqqg.supabase.co"
ENV NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="sb_publishable_7Q33u13zzB4rgm4d-PnYWw_8GI89hmc"
RUN pnpm exec prisma generate
RUN pnpm build
CMD ["pnpm", "start"]
