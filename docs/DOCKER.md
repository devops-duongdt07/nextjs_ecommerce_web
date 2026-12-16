# Docker Guide - eCommerce Web

Hướng dẫn chi tiết về cách sử dụng Docker để chạy ứng dụng eCommerce Web.

## Mục lục

1. [Tổng quan](#tổng-quan)
2. [Cấu trúc files](#cấu-trúc-files)
3. [Dockerfile](#dockerfile)
4. [Docker Compose](#docker-compose)
5. [Các lệnh thường dùng](#các-lệnh-thường-dùng)
6. [Troubleshooting](#troubleshooting)

---

## Tổng quan

Ứng dụng gồm 3 services chạy trong Docker:

| Service | Image | Port | Mô tả |
|---------|-------|------|-------|
| `db` | postgres:16-alpine | 5432 | PostgreSQL database |
| `migrate` | Dockerfile, stage `builder` | - | Chạy `prisma migrate deploy` + `prisma db seed` **một lần** rồi thoát |
| `app` | Dockerfile, stage `runner` (mặc định) | 3000 | Next.js app (Frontend + Backend API), chạy `node server.js` |

Thứ tự khởi động: `db` healthy → `migrate` chạy xong (exit 0) → `app` start.

**Luồng hoạt động:**

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Compose                          │
│  ┌─────────────────┐         ┌─────────────────────────┐   │
│  │   PostgreSQL    │         │      Next.js App        │   │
│  │   (db:5432)     │◄───────►│   (app:3000)            │   │
│  │                 │         │   node server.js        │   │
│  │  - Category     │         │  - Frontend (React)     │   │
│  │  - Product      │         │  - Backend (API Routes) │   │
│  │  - Order        │         │  - Prisma ORM           │   │
│  │  - CartItem     │         │                         │   │
│  └────────┼────────┘         └─────────────────────────┘   │
│  ┌────────┴────────┐  migrate deploy + db seed (1 lần)     │
│  │    migrate      │  rồi thoát, app mới được start        │
│  └─────────────────┘                                        │
│          ▲                              ▲                   │
│          │                              │                   │
└──────────┼──────────────────────────────┼───────────────────┘
           │                              │
      Port 5432                      Port 3000
           │                              │
           ▼                              ▼
    ┌─────────────┐              ┌─────────────────┐
    │  DB Tools   │              │    Browser      │
    │  (optional) │              │ localhost:3000  │
    └─────────────┘              └─────────────────┘
```

---

## Cấu trúc files

```
ecommerce-web/
├── Dockerfile              # Multi-stage: deps → builder → runner
├── docker-compose.yml      # Định nghĩa và orchestrate services
├── .dockerignore           # Files không copy vào image
├── prisma/
│   ├── schema.prisma       # Database schema
│   ├── migrations/         # Migration files
│   └── seed.ts             # Seed data
└── docs/
    └── DOCKER.md           # File này
```

---

## Dockerfile

Dockerfile dùng **multi-stage build** với 3 stage. Chỉ stage cuối (`runner`) là image chạy app; hai stage đầu chỉ để build.

```dockerfile
# ───────────── deps: cài node_modules theo lockfile ─────────────
FROM node:24-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm config set fetch-timeout 600000 && pnpm install --frozen-lockfile

# ───────────── builder: prisma generate + next build ─────────────
FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_SUPABASE_URL="https://example.supabase.co"
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="your-key"
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY \
    DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres" \
    NEXT_TELEMETRY_DISABLED=1
RUN pnpm exec prisma generate
RUN pnpm build

# ───────────── runner: image cuối, chỉ có node + bản build ─────────────
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 \
    DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres"
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

> Giá trị `ARG` ở trên là ví dụ; giá trị thật nằm trong `Dockerfile`.

### Vai trò từng stage

| Stage | Làm gì | Có trong image cuối? |
|-------|--------|----------------------|
| `deps` | Chỉ copy `package.json` + lockfile rồi `pnpm install`. Code đổi mà dependency không đổi → layer này dùng lại cache | Không |
| `builder` | Copy `node_modules` từ `deps` + toàn bộ source, chạy `prisma generate` và `next build` | Không (nhưng service `migrate` dùng stage này) |
| `runner` | Chỉ copy output `standalone` của Next.js, `.next/static` và `public/` | **Có** – đây là image chạy app |

### Giải thích các điểm chính

| Điểm | Mô tả |
|------|-------|
| `output: "standalone"` | Bật trong `next.config.ts`. `next build` sinh ra `.next/standalone/` gồm `server.js` + đúng các file trong `node_modules` mà app cần (trace bằng `@vercel/nft`), nên không phải copy cả `node_modules` |
| Copy `.next/static` và `public/` | `server.js` không tự copy hai thư mục này; phải đặt cạnh nó thì mới phục vụ được CSS/JS/ảnh |
| `ARG NEXT_PUBLIC_*` | Biến `NEXT_PUBLIC_*` được **nhúng vào bundle lúc build**, nên phải có ở stage `builder`. Ghi đè bằng `--build-arg` (xem bên dưới) |
| `DATABASE_URL` | Giá trị mặc định trỏ tới service `db`. `prisma generate` không kết nối DB; lúc chạy, docker-compose truyền giá trị thật |
| Gỡ npm / npx / corepack / yarn | Lúc chạy chỉ cần `node`. Các package manager này kèm `tar`, `undici` bản cũ có lỗ hổng HIGH → Trivy image scan trong CI fail |
| `USER node` | Không chạy container bằng `root` (Trivy DS-0002). Image `node:alpine` có sẵn user `node`; `--chown=node:node` để user này đọc được file |
| `HOSTNAME=0.0.0.0` | `server.js` phải listen trên mọi interface thì mới truy cập được từ ngoài container |
| `CMD ["node", "server.js"]` | Node là PID 1, nhận SIGTERM trực tiếp → `docker stop` dừng nhanh, không phải đợi 10s |

### Build image

```bash
# Build image cuối (stage runner)
docker build -t ecommerce-web .

# Ghi đè biến NEXT_PUBLIC_* lúc build
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-key \
  -t ecommerce-web .

# Chỉ build tới stage builder (image có pnpm + Prisma CLI)
docker build --target builder -t ecommerce-web:builder .
```

**Lưu ý quan trọng:**
- `prisma generate` chỉ tạo Prisma Client, **không tạo tables** trong database
- Image `runner` **không có** pnpm, npm, Prisma CLI hay tsx → không chạy được migrate/seed trong container `app`. Việc đó do service `migrate` đảm nhận

---

## Docker Compose

```yaml
services:
  # === DATABASE ===
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: postgres
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

  # === MIGRATION + SEED (chạy 1 lần rồi thoát) ===
  migrate:
    build:
      context: .
      target: builder
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/postgres
    depends_on:
      db:
        condition: service_healthy
    command: sh -c "pnpm exec prisma migrate deploy && pnpm exec prisma db seed"

  # === APPLICATION ===
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/postgres
      NEXT_PUBLIC_SUPABASE_URL: https://example.supabase.co
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: your-key
    depends_on:
      migrate:
        condition: service_completed_successfully

volumes:
  postgres_data:
```

**Giải thích chi tiết:**

### Service `db` (PostgreSQL)

| Thuộc tính | Giá trị | Mô tả |
|------------|---------|-------|
| `image` | postgres:16-alpine | Image PostgreSQL 16 (Alpine) |
| `environment` | POSTGRES_* | Credentials database |
| `volumes` | postgres_data:/var/lib/postgresql/data | Lưu data persistent |
| `ports` | 5432:5432 | Expose port để truy cập từ host |
| `healthcheck` | pg_isready | Kiểm tra database sẵn sàng |

### Service `migrate` (migration + seed)

| Thuộc tính | Giá trị | Mô tả |
|------------|---------|-------|
| `build.target` | builder | Build tới stage `builder` – stage này còn pnpm, Prisma CLI, tsx và `prisma/seed.ts` |
| `environment` | DATABASE_URL | Trỏ tới service `db` |
| `depends_on` | db (service_healthy) | Đợi database healthy mới chạy |
| `command` | migrate deploy + db seed | Chạy xong thì container thoát (exit 0) |

Chạy theo thứ tự:
1. **`prisma migrate deploy`** → Tạo tables từ migration files
2. **`prisma db seed`** → **Xoá** catalog + orders rồi insert lại data mẫu (chạy lại mỗi lần `docker compose up`)

Sau khi chạy xong, `docker compose ps -a` sẽ hiện `migrate` ở trạng thái `exited (0)`: đây là bình thường.

### Service `app` (Next.js)

| Thuộc tính | Giá trị | Mô tả |
|------------|---------|-------|
| `build` | . | Build Dockerfile tới stage cuối (`runner`) |
| `ports` | 3000:3000 | Expose port web |
| `environment` | DATABASE_URL, ... | Biến môi trường runtime (code server đọc lúc chạy) |
| `depends_on` | migrate (service_completed_successfully) | Chỉ start khi `migrate` đã chạy xong **và thành công**. `migrate` lỗi → `app` không start |
| `command` | (không khai báo) | Dùng `CMD ["node", "server.js"]` của Dockerfile |

> `NEXT_PUBLIC_*` trong `environment` chỉ có tác dụng với code chạy trên server. Code chạy trên trình duyệt đã được nhúng giá trị lúc `docker build` (xem `ARG` trong Dockerfile).

---

## Các lệnh thường dùng

### Khởi động

```bash
# Chạy tất cả services (background)
docker compose up -d

# Chạy và build lại image (khi thay đổi code)
docker compose up -d --build

# Chạy và xem logs trực tiếp
docker compose up
```

### Xem trạng thái

```bash
# Xem services đang chạy
docker compose ps

# Xem logs tất cả services
docker compose logs -f

# Xem logs 1 service cụ thể
docker compose logs -f app
docker compose logs -f db
```

### Dừng services

```bash
# Dừng tất cả (giữ data)
docker compose down

# Dừng và xóa data (reset database)
docker compose down -v
```

### Thực thi lệnh trong container

Container `app` không có pnpm / Prisma CLI, nên các lệnh Prisma chạy qua service `migrate` (image `builder`):

```bash
# Chạy lại migrate + seed
docker compose run --rm migrate

# Chạy 1 lệnh Prisma bất kỳ
docker compose run --rm migrate pnpm exec prisma migrate deploy
docker compose run --rm migrate pnpm exec prisma db seed

# Prisma Studio: chạy từ host, trỏ vào DB của compose
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres pnpm exec prisma studio

# Truy cập shell trong container
docker compose exec app sh          # user `node`, không có npm/pnpm
docker compose exec db psql -U postgres
```

### Build và quản lý images

```bash
# Build image với tag
docker build -t duongdtdev07/ecommerce-web:1.0.0 .

# Quét lỗ hổng image giống CI
trivy image --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed duongdtdev07/ecommerce-web:1.0.0

# Push lên Docker Hub
docker push duongdtdev07/ecommerce-web:1.0.0

# Xem images
docker images | grep ecommerce
```

---

## Troubleshooting

### Lỗi 1: Port already allocated

**Lỗi:**
```
Bind for 0.0.0.0:3000 failed: port is already allocated
```

**Nguyên nhân:** Port 3000 đang bị chiếm bởi container hoặc process khác.

**Cách fix:**
```bash
# Tìm và dừng container đang dùng port 3000
docker ps --filter "publish=3000" -q | xargs -r docker stop

# Hoặc đổi port trong docker-compose.yml
ports:
  - "3001:3000"  # Truy cập qua localhost:3001
```

### Lỗi 2: Table does not exist

**Lỗi:**
```
The table `public.Product` does not exist in the current database.
```

**Nguyên nhân:** Database chưa có tables (service `migrate` chưa chạy hoặc bị lỗi).

**Cách fix:**
```bash
# Xem migrate có lỗi không
docker compose ps -a
docker compose logs migrate

# Chạy lại migrate + seed
docker compose run --rm migrate
```

### Lỗi 3: Thiếu biến môi trường

**Lỗi:**
```
Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY trong .env
```

**Nguyên nhân:** Biến môi trường chưa được set. `NEXT_PUBLIC_*` cần ở **cả hai** chỗ: lúc build (cho code trình duyệt) và lúc chạy (cho code server).

**Cách fix:**
1. Kiểm tra file `.env` local để lấy giá trị
2. Lúc build: truyền `--build-arg` (hoặc sửa giá trị mặc định của `ARG` trong Dockerfile):
   ```bash
   docker build --build-arg NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
                --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-key .
   ```
3. Lúc chạy: thêm vào `docker-compose.yml`:
   ```yaml
   environment:
     NEXT_PUBLIC_SUPABASE_URL: https://your-project.supabase.co
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: your-key
   ```

### Lỗi 4: Database connection refused

**Lỗi:**
```
Connection refused to db:5432
```

**Nguyên nhân:** App (hoặc migrate) start trước khi database sẵn sàng.

**Cách fix:** Đảm bảo có `healthcheck` và chuỗi `depends_on` với condition:
```yaml
migrate:
  depends_on:
    db:
      condition: service_healthy

app:
  depends_on:
    migrate:
      condition: service_completed_successfully

db:
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U postgres"]
    interval: 5s
    timeout: 5s
    retries: 5
```

### Lỗi 5: Không thể kết nối database từ host

**Nguyên nhân:** Sử dụng sai hostname.

**Cách fix:**
- **Từ trong container:** Dùng `db` (tên service)
- **Từ host machine:** Dùng `localhost`

```bash
# Từ host
psql -h localhost -U postgres -d postgres

# Connection string từ host
postgresql://postgres:postgres@localhost:5432/postgres
```

### Lỗi 6: `pnpm: not found` / `npm: not found` trong container app

**Nguyên nhân:** Image `runner` đã gỡ hết package manager (cố ý, để giảm lỗ hổng).

**Cách fix:** Lệnh Prisma/pnpm chạy qua `docker compose run --rm migrate <lệnh>`. Muốn debug bằng image đầy đủ công cụ: `docker build --target builder -t ecommerce-web:builder .`

### Lỗi 7: `app` không start, `migrate` báo exited (1)

**Nguyên nhân:** Migrate hoặc seed lỗi → `service_completed_successfully` không thoả → compose không start `app`.

**Cách fix:** `docker compose logs migrate` để xem lỗi, sửa xong chạy lại `docker compose up -d`.

### Lỗi 8: Trang không có CSS/JS, ảnh trong `public/` trả 404

**Nguyên nhân:** Thiếu bước copy `.next/static` hoặc `public/` vào stage `runner` (`server.js` không tự phục vụ khi thiếu hai thư mục này).

**Cách fix:** Kiểm tra hai dòng `COPY --from=builder ... /app/.next/static` và `... /app/public` trong Dockerfile.

---

## Best Practices

### 1. Sử dụng .dockerignore

Tạo file `.dockerignore` để giảm kích thước image:

```
node_modules
.next
.git
*.md
.env.local
```

### 2. Sử dụng env_file cho secrets

Thay vì hardcode trong docker-compose.yml:

```yaml
app:
  env_file:
    - .env.production
```

### 3. Multi-stage build + standalone (đang dùng)

Dockerfile hiện tại đã áp dụng (xem phần [Dockerfile](#dockerfile)):
- Image cuối chỉ có `node` + output `standalone`, không có `node_modules` đầy đủ, không có package manager
- Chạy bằng user `node`, không phải `root`
- CI quét image bằng Trivy (HIGH/CRITICAL) – có package manager trong image là pipeline fail

### 4. Health check cho app

Image `runner` không có `curl`, nhưng Alpine có sẵn `wget` (BusyBox):

```yaml
app:
  healthcheck:
    test: ["CMD", "wget", "-q", "--spider", "http://localhost:3000/"]
    interval: 30s
    timeout: 10s
    retries: 3
```

---

## Quick Reference

| Mục đích | Lệnh |
|----------|------|
| Khởi động | `docker compose up -d` |
| Khởi động + rebuild | `docker compose up -d --build` |
| Dừng | `docker compose down` |
| Dừng + xóa data | `docker compose down -v` |
| Xem logs | `docker compose logs -f` |
| Xem trạng thái | `docker compose ps` |
| Vào shell app | `docker compose exec app sh` |
| Vào PostgreSQL | `docker compose exec db psql -U postgres` |
| Chạy lại migrate + seed | `docker compose run --rm migrate` |
| Chạy riêng migrate | `docker compose run --rm migrate pnpm exec prisma migrate deploy` |
| Xem log migrate | `docker compose logs migrate` |
| Test API | `curl http://localhost:3000/api/products` |
