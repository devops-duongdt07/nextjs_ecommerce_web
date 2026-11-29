# Tutorial: viết `.dockerignore` cho project Next.js

Tài liệu này hướng dẫn cách **tự xác định** nội dung `.dockerignore` thay vì copy từ template.
Ví dụ và số liệu lấy từ chính repo `ecommerce-web` (Next 16 + pnpm + Prisma).

---

## TL;DR

```bash
# 1. Xem "nguyên liệu" thật của project
git ls-files

# 2. Xem những gì đã bị git coi là rác (≈ 90% đáp án)
git status --ignored --short

# 3. Kiểm chứng, không đoán
docker build --progress=plain -t ctx-test . 2>&1 | grep -i "transferring context"
```

Nguyên tắc duy nhất cần nhớ:

> `.dockerignore` không phải "danh sách file rác".
> Nó là **danh sách mọi thứ `docker build` không cần**, suy ra từ câu hỏi ngược: *build cần đúng những gì?*

---

## 1. `.dockerignore` thực chất làm gì

Khi chạy `docker build .`, Docker **tar toàn bộ thư mục hiện tại** rồi gửi lên daemon.
`.dockerignore` là bộ lọc áp lên quá trình tar đó.

Ba hậu quả nếu không có nó (hoặc viết sai):

| Vấn đề | Hậu quả |
|---|---|
| Gửi quá nhiều | Build chậm, tốn RAM/disk. Repo này: `node_modules` 1.6G + `.next` 1.6G, trong khi source thật chỉ ~2MB |
| Cache sai | `COPY . .` lấy hash của **toàn bộ context** làm cache key. Sửa 1 chữ trong `README.md` → `pnpm build` chạy lại từ đầu |
| Rò rỉ secret | `COPY . .` vô tình mang `.env` vào image, push lên registry là lộ `DATABASE_URL`, key Supabase |

Điểm rất dễ lẫn:

> **`.dockerignore` kiểm soát build context, KHÔNG kiểm soát nội dung image.**
> Image to là do Dockerfile `COPY` cái gì. Context bẩn là do thiếu `.dockerignore`.

Vì vậy: image phình to → sửa Dockerfile. Build chậm / lộ secret → sửa `.dockerignore`.

---

## 2. Cách xác định: đi từ "cần gì", không phải "có gì"

### 2.1 Dùng git làm whitelist

Git đã phân loại hộ bạn:

```bash
git ls-files                    # 90 file = toàn bộ nguyên liệu thật
git status --ignored --short    # những gì git coi là build output / rác
```

`.gitignore` là **bản nháp 90%** của `.dockerignore`, vì logic giống nhau: *thứ sinh lại được thì không gửi đi*.
Khác biệt: `.dockerignore` phải chặt hơn ở phần **secret**.

### 2.2 Bốn câu hỏi lọc

Duyệt từng nhóm trong `git ls-files` và hỏi:

| Câu hỏi | Nếu CÓ | Ví dụ trong repo này |
|---|---|---|
| Dockerfile có `COPY` nó (trực tiếp hoặc qua `COPY . .`) không? | **giữ** | `src/`, `public/`, `prisma/schema.prisma`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json` |
| Nó sinh lại được từ lockfile/source? | **ignore** | `node_modules/`, `.next/`, `tsconfig.tsbuildinfo` |
| Nó là bí mật? | **ignore, luôn luôn** | `.env`, `.env.local` |
| Build không đọc tới **và** nội dung đổi thường xuyên? | **ignore** (để bảo vệ cache) | `README.md`, `AGENTS.md`, `.git/`, `terraform.tfstate`, `.DS_Store` |

Câu cuối là câu hay bị bỏ qua. `Dockerfile` và `docker-compose*.yml` cũng thuộc nhóm này — xem mục 4.

### 2.3 Ranh giới quan trọng: "công cụ build" vs "đầu vào build"

Hai loại file trông giống nhau nhưng xử lý ngược nhau:

| Loại | Ví dụ | Ignore được? |
|---|---|---|
| **Công cụ** — Docker tự xử lý riêng | `Dockerfile`, `docker-compose*.yml` | ✅ Được. Docker luôn gửi Dockerfile dù nó bị ignore; compose không bao giờ được `docker build` đọc |
| **Đầu vào** — chương trình build đọc | `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `prisma/schema.prisma`, lockfile | ❌ **Không bao giờ** |

Đây là lỗi tốn kém nhất khi viết `.dockerignore`: ignore nhầm một file **đầu vào**.

---

## 3. Cú pháp pattern & các bẫy

`.dockerignore` dùng cú pháp gần giống `.gitignore` nhưng **không giống hoàn toàn**.

| Cú pháp | Ý nghĩa |
|---|---|
| `# comment` | Comment — chỉ khi `#` đứng **đầu dòng** |
| dòng trống | Bỏ qua |
| `*.log` | Glob: `*` khớp trong một cấp thư mục |
| `**/node_modules` | `**` khớp nhiều cấp |
| `!file` | Ngoại lệ (un-ignore). **Thứ tự quan trọng: dòng khớp cuối cùng thắng** |
| `/foo/bar`, `foo/bar/` | Tương đương `foo/bar` |

### Bẫy 1 — pattern neo ở gốc context

`node_modules` chỉ khớp `./node_modules`, **không** khớp `packages/a/node_modules`.

- Repo này `pnpm-workspace.yaml` chưa khai báo `packages:` → chỉ có `node_modules` ở gốc → `node_modules/` là đủ.
- Nếu sau này thêm workspace packages → phải dùng `**/node_modules`.

### Bẫy 2 — thư mục vs file

```dockerignore
terraform/            # ❌ chỉ khớp THƯ MỤC tên terraform
terraform.tfstate*    # ✅ khớp file terraform.tfstate
```

Repo này có file `terraform.tfstate` ở gốc, **không** có thư mục `terraform/` → dòng đầu là no-op.

### Bẫy 3 — sai phần mở rộng

```dockerignore
next.config.js        # ❌ repo dùng next.config.ts → DÒNG NÀY VÔ DỤNG
next.config.ts        # ❌❌ TỆ HƠN: đây là file build thật, ignore = chết build
```

Đừng "sửa" một dòng vô dụng thành dòng phá hoại. Nếu không chắc file đó là đầu vào hay rác → **kiểm tra bằng `grep`/`ls`, đừng phỏng đoán theo tên**.

### Bẫy 4 — negation phải đứng sau

```dockerignore
.env
.env.*
!.env.example    # chỉ có tác dụng vì nằm SAU
```

### Bẫy 5 — `dist/`, `LICENSE`... từ template

Template Node.js generic hay có `dist/`, `LICENSE`, `*.log`. Project Next.js không sinh `dist/` (nó sinh `.next/`). Dòng thừa không gây lỗi nhưng gây **nhiễu** — người review không biết dòng nào là thật.

---

## 4. Vì sao ignore `Dockerfile` và `docker-compose*.yml`?

Vì `COPY . .` ở stage builder lấy hash của toàn context làm cache key:

```
sửa 1 dòng docker-compose.yml (đổi port)
  → context đổi
  → layer COPY . . đổi cache key
  → prisma generate + pnpm build chạy lại từ đầu (~vài phút)
```

Ignore chúng đi thì việc sửa compose/Dockerfile không còn ảnh hưởng tới layer build.

Docker vẫn đọc được `Dockerfile` dù nó nằm trong `.dockerignore` — file này được gửi riêng, không qua context.

---

## 5. Quy trình 5 bước

1. `git ls-files` → danh sách nguyên liệu.
2. `git status --ignored --short` → danh sách rác đã biết.
3. Duyệt bằng **4 câu hỏi** ở mục 2.2.
4. Kiểm chứng (mục 6).
5. Chỉ commit khi context đã nhỏ và build vẫn chạy.

---

## 6. Kiểm chứng — đừng tin cảm giác

### 6.1 Xem nhanh context sẽ gồm những gì (không cần Docker)

`rsync` đọc `--exclude-from` với cú pháp gần y hệt `.dockerignore`:

```bash
rsync -rn --out-format='%n' --exclude-from=.dockerignore ./ /tmp/ctx-preview/ \
  | sort > /tmp/ctx-list.txt

wc -l < /tmp/ctx-list.txt              # số entry
grep -E 'next\.config\.ts|tsconfig\.json' /tmp/ctx-list.txt   # file đầu vào còn không?
```

Nếu một file **đầu vào** không có trong danh sách → `.dockerignore` của bạn đang phá build.

### 6.2 Dung lượng context thật (chuẩn nhất)

```bash
docker build --progress=plain -t ctx-test . 2>&1 | grep -i "transferring context"
# => transferring context: 2.31MB   ✅
# => transferring context: 3.2GB    ❌ ignore chưa ăn
```

### 6.3 Bắt lỗi "ignore nhầm" bằng build thật

```bash
docker build -t app .          # fail = đã ignore thứ build cần
```

### 6.4 Xem image có rác không (lỗi Dockerfile, không phải ignore)

```bash
docker run --rm --entrypoint sh <image> -c 'du -sh /app/* | sort -h'
docker history <image>
# hoặc: dive <image>
```

---

## 7. Đáp án tham khảo cho repo này

> Tự viết trước, chỉ mở phần này để đối chiếu.

```dockerignore
# ---------- Sinh lại được ----------
node_modules/
.next/
*.tsbuildinfo

# ---------- Bí mật ----------
.env
.env.*

# ---------- Rác của máy / VCS / tooling ----------
.git/
.gitignore
.DS_Store
terraform.tfstate*
prisma/dev.db

# ---------- Build không đọc tới, đổi thường xuyên → bảo vệ cache ----------
Dockerfile
docker-compose*.yml
README.md
AGENTS.md
CLAUDE.md

# ---------- Tuỳ chọn ----------
# Repo đang giữ cả package-lock.json (npm) lẫn pnpm-lock.yaml;
# Dockerfile chỉ dùng pnpm-lock.yaml nên file npm là thừa 301KB:
# package-lock.json
# Nếu sau này pnpm-workspace.yaml có "packages:" thì thêm:
# **/node_modules
```

Giải thích nhanh từng nhóm:

| Nhóm | Vì sao |
|---|---|
| `node_modules/`, `.next/` | 1.6G mỗi cái, sinh lại từ lockfile |
| `*.tsbuildinfo` | cache TS, 181KB, sinh lại được |
| `.env`, `.env.*` | secret; nếu build cần thì dùng `--mount=type=secret`, không `COPY` |
| `.git/` | 2.1M + mỗi commit làm đổi context |
| `terraform.tfstate*` | file có thật ở gốc, có thể chứa thông tin hạ tầng |
| `prisma/dev.db` | SQLite dev, có thật trong repo |
| `Dockerfile`, `docker-compose*.yml` | bảo vệ cache của `COPY . .` |
| `README.md`, `AGENTS.md`, `CLAUDE.md` | tài liệu, đổi thường xuyên, không ảnh hưởng build |

### Những file **phải** còn trong context

| File | Vì sao |
|---|---|
| `next.config.ts` | chứa `output: "standalone"` và `images.remotePatterns` |
| `tsconfig.json` | chứa `paths: { "@/*": ["./src/*"] }` — repo có **80 import `@/...` trên 41 file** |
| `postcss.config.mjs` | Tailwind v4 cần |
| `prisma/schema.prisma`, `prisma.config.ts` | `prisma generate` cần |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | cài dependency |
| `public/`, `src/` | source thật |

---

## 8. Case study: 3 lỗi thật đã gặp khi viết file này

| Lỗi viết ra | Loại | Hậu quả thực tế |
|---|---|---|
| `tsconfig.json` | ignore nhầm đầu vào | Next tự sinh tsconfig mới, mất `paths` → `Can't resolve '@/lib/prisma'` |
| `next.config.ts` (sau khi "sửa" từ `next.config.js`) | ignore nhầm đầu vào | Mất `output: "standalone"` → `COPY /app/.next/standalone` **not found**; mất `remotePatterns` → ảnh Unsplash fail build |
| `terraform/` | pattern trượt mục tiêu | File thật là `terraform.tfstate` ở gốc → vẫn lọt context |

Bài học gói gọn:

1. **Config của builder là đầu vào, không phải rác.**
2. **Pattern khớp theo đường dẫn, không khớp theo "tên na ná".**
3. **Không chắc thì kiểm bằng lệnh, không đoán theo đuôi file.**

---

## 9. Checklist trước khi commit

- [ ] Mọi file **đầu vào** (`next.config.*`, `tsconfig.json`, `postcss.config.mjs`, `prisma/schema.prisma`, lockfile) **không** nằm trong ignore
- [ ] `.env*` đã ignore (và nếu build cần biến → dùng build secret, không `COPY`)
- [ ] Context < ~10MB (`transferring context` khi build)
- [ ] `docker build` chạy thành công
- [ ] Không còn dòng "bia mộ" (`# file cũ ...`) hay dòng template vô nghĩa (`dist/`, `LICENSE`)
- [ ] Pattern dùng `**/` nếu project có nested `node_modules`
- [ ] `Dockerfile` + `docker-compose*.yml` đã ignore để bảo vệ cache
