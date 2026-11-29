FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
ENV DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres"
RUN pnpm exec prisma generate
RUN pnpm build
CMD ["pnpm", "start"]