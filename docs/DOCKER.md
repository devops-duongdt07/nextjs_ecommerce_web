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

Ứng dụng bao gồm 2 services chạy trong Docker:

| Service | Image | Port | Mô tả |
|---------|-------|------|-------|
| `app` | Build từ Dockerfile | 3000 | Next.js app (Frontend + Backend API) |
| `db` | postgres:16-alpine | 5432 | PostgreSQL database |

**Luồng hoạt động:**

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Compose                          │
│  ┌─────────────────┐         ┌─────────────────────────┐   │
│  │   PostgreSQL    │         │      Next.js App        │   │
│  │   (db:5432)     │◄───────►│   (app:3000)            │   │
│  │                 │         │                         │   │
│  │  - Category     │         │  - Frontend (React)     │   │
│  │  - Product      │         │  - Backend (API Routes) │   │
│  │  - Order        │         │  - Prisma ORM           │   │
│  │  - User         │         │                         │   │
│  └─────────────────┘         └─────────────────────────┘   │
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
├── Dockerfile              # Build image cho app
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

```dockerfile
FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
ENV DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres"
ENV NEXT_PUBLIC_SUPABASE_URL="https://example.supabase.co"
ENV NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="your-key"
RUN pnpm exec prisma generate
RUN pnpm build
CMD ["pnpm", "start"]
```

**Giải thích từng bước:**

| Bước | Lệnh | Mô tả |
|------|------|-------|
| 1 | `FROM node:24-alpine` | Base image Node.js 24 (Alpine Linux - nhẹ) |
| 2 | `WORKDIR /app` | Thư mục làm việc trong container |
| 3 | `RUN corepack enable` | Kích hoạt pnpm package manager |
| 4 | `COPY . .` | Copy source code vào container |
| 5 | `RUN pnpm install` | Cài đặt dependencies |
| 6 | `ENV ...` | Đặt biến môi trường |
| 7 | `RUN pnpm exec prisma generate` | Generate Prisma Client |
| 8 | `RUN pnpm build` | Build Next.js production |
| 9 | `CMD ["pnpm", "start"]` | Lệnh chạy khi container start |

**Lưu ý quan trọng:**
- `prisma generate` chỉ tạo Prisma Client, **không tạo tables** trong database
- `prisma migrate deploy` phải chạy sau khi database đã sẵn sàng (trong docker-compose)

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
      db:
        condition: service_healthy
    command: sh -c "pnpm exec prisma migrate deploy && pnpm exec prisma db seed && pnpm start"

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

### Service `app` (Next.js)

| Thuộc tính | Giá trị | Mô tả |
|------------|---------|-------|
| `build` | . | Build từ Dockerfile trong thư mục hiện tại |
| `ports` | 3000:3000 | Expose port web |
| `environment` | DATABASE_URL, ... | Biến môi trường runtime |
| `depends_on` | db (service_healthy) | Đợi database healthy mới start |
| `command` | migrate + seed + start | Tự động setup database |

### Startup Command

```bash
sh -c "pnpm exec prisma migrate deploy && pnpm exec prisma db seed && pnpm start"
```

Chạy theo thứ tự:
1. **`prisma migrate deploy`** → Tạo tables từ migration files
2. **`prisma db seed`** → Insert data mẫu
3. **`pnpm start`** → Chạy Next.js server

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

```bash
# Chạy Prisma commands
docker compose exec app pnpm exec prisma migrate deploy
docker compose exec app pnpm exec prisma db seed
docker compose exec app pnpm exec prisma studio

# Truy cập shell trong container
docker compose exec app sh
docker compose exec db psql -U postgres
```

### Build và quản lý images

```bash
# Build image với tag
docker build -t duongdtdev07/ecommerce-web:1.0.0 .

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

**Nguyên nhân:** Database chưa có tables (chưa chạy migrate).

**Cách fix:**
```bash
# Chạy migrate thủ công
docker compose exec app pnpm exec prisma migrate deploy

# Seed data
docker compose exec app pnpm exec prisma db seed
```

### Lỗi 3: Thiếu biến môi trường

**Lỗi:**
```
Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY trong .env
```

**Nguyên nhân:** Biến môi trường chưa được set trong Dockerfile hoặc docker-compose.yml.

**Cách fix:**
1. Kiểm tra file `.env` local để lấy giá trị
2. Thêm vào `docker-compose.yml`:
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

**Nguyên nhân:** App start trước khi database sẵn sàng.

**Cách fix:** Đảm bảo có `healthcheck` và `depends_on` với condition:
```yaml
app:
  depends_on:
    db:
      condition: service_healthy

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

### 3. Multi-stage build (tối ưu size)

```dockerfile
# Build stage
FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build

# Production stage
FROM node:24-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
CMD ["pnpm", "start"]
```

### 4. Health check cho app

```yaml
app:
  healthcheck:
    test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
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
| Chạy migrate | `docker compose exec app pnpm exec prisma migrate deploy` |
| Chạy seed | `docker compose exec app pnpm exec prisma db seed` |
| Test API | `curl http://localhost:3000/api/products` |
