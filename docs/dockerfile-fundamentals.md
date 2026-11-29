# Dockerfile — hiểu bằng cách "làm tay trước"

Bản dễ hiểu. Không có lý thuyết suông: mỗi instruction đều được giải thích như **một việc bạn sẽ tự làm bằng tay**.

> **Nếu chỉ có 5 phút:** đọc mục **0 → 3** là đủ hiểu. Mục 4 trở đi là áp dụng và thực hành, đọc khi cần.

---

## 0. Ý tưởng gốc — chỉ có thế này

Tưởng tượng bạn thuê một **máy Linux trắng** (không có Node, không có gì). Muốn app chạy trên đó, bạn phải SSH vào và làm 5 việc bằng tay:

1. Cài Node
2. Tạo thư mục, chép code lên
3. Cài thư viện
4. Build
5. Chạy app

**Dockerfile chính là 5 việc đó, viết ra thành lệnh** — để Docker làm hộ, trên mọi máy, giống hệt nhau.

Vậy thôi. Mỗi instruction dưới đây chỉ là "phiên bản ghi lại" của một hành động tay:

| Việc làm tay | Instruction |
|---|---|
| Cài Node | `FROM node:24-alpine` |
| `cd` vào thư mục | `WORKDIR /app` |
| Chép code lên | `COPY` |
| Cài thư viện / build | `RUN` |
| Bật app lên | `CMD` |

---

## 1. App nhỏ nhất — làm tay rồi dịch sang Dockerfile

Giả sử app chỉ có 1 file:

```js
// hello.js
console.log("xin chào");
```

### Làm tay trên máy trắng

```bash
# 1. cài Node
# 2. tạo thư mục
mkdir /app && cd /app
# 3. chép code lên
cp hello.js .
# 4. (không có gì để build)
# 5. chạy
node hello.js
```

### Ghi lại thành Dockerfile

```dockerfile
FROM node:24-alpine     # 1. máy đã cài sẵn Node 24
WORKDIR /app            # 2. mkdir /app && cd /app
COPY hello.js .         # 3. chép hello.js vào thư mục hiện tại
CMD ["node", "hello.js"] # 5. chạy
```

```bash
docker build -t lab1 .
docker run --rm lab1     # → xin chào
```

> **`FROM` không phải "cài Node"** — nó là "thuê một máy đã cài sẵn Node 24".
> Bạn không cần biết cài Node thế nào; người ta làm sẵn image đó rồi.

Đến đây bạn đã hiểu 4/6 instruction. Không có gì bí ẩn.

---

## 2. Thêm thư viện — và vì sao `COPY` phải đặt đúng chỗ

App thật cần thư viện. Làm tay:

```bash
mkdir /app && cd /app
cp package.json pnpm-lock.yaml .   # danh sách thư viện
cp -r src public .                 # code
pnpm install                       # cài thư viện
pnpm build                         # build
pnpm start                         # chạy
```

Dịch thẳng sang Dockerfile:

```dockerfile
FROM node:24-alpine
WORKDIR /app
RUN corepack enable          # có sẵn pnpm để cài
COPY . .                     # chép TẤT CẢ lên
RUN pnpm install             # cài thư viện
RUN pnpm build
CMD ["pnpm", "start"]
```

Chạy được. **Nhưng có một vấn đề rất tốn tiền**, và hiểu nó là hiểu Docker.

### "Docker chụp ảnh sau mỗi bước"

Sau **mỗi** instruction, Docker chụp lại toàn bộ filesystem thành 1 tấm ảnh (gọi là **layer**).
Lần build sau, Docker so từng bước:

- Bước này **không có gì thay đổi** → dùng lại ảnh cũ, in `CACHED`, 0 giây.
- Bước này **có thay đổi** → chụp ảnh mới, **và mọi bước sau nó cũng phải chụp lại**.

Giờ nhìn lại thứ tự trên:

```
COPY . .        ← bạn sửa 1 file .tsx  →  ảnh này ĐỔI
RUN pnpm install ← ảnh trước đổi  →  CÀI LẠI 823MB 💸
RUN pnpm build   ← cũng chạy lại
```

`package.json` không hề đổi, nhưng `pnpm install` vẫn chạy lại — vì **nó không nhìn vào `package.json`, nó nhìn vào tấm ảnh trước đó**.

### Cách sửa: chép danh sách thư viện ra trước

```dockerfile
FROM node:24-alpine
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./   # chỉ 3 file
RUN pnpm install                                          # CACHED khi sửa code ✅

COPY . .        # code, đổi thường xuyên → để dưới
RUN pnpm build  # build lại là đúng
CMD ["pnpm", "start"]
```

> **Quy tắc duy nhất cần nhớ: thứ ít đổi để trên, thứ hay đổi để dưới.**

Tự kiểm 20 giây: xem mục Lab B ở cuối.

---

## 3. `RUN` và `CMD` khác nhau ở đâu

Đây là chỗ hay nhầm nhất, nhưng rất đơn giản:

| | Giống như | Xảy ra khi |
|---|---|---|
| `RUN` | **Nấu ăn** trong bếp | **Lúc build** — kết quả (file) bị đóng băng vào ảnh |
| `CMD` | **Dọn món ra bàn** | **Lúc container chạy** |

Hệ quả:

- `RUN pnpm install` → `node_modules` nằm sẵn trong image → container bật lên trong 1 giây.
- `CMD pnpm install` → mỗi lần chạy container mới cài lại → chậm, và không có mạng là chết.

Nói cách khác: **`RUN` là việc bạn làm lúc chuẩn bị; `CMD` là việc xảy ra khi khách vào quán.**

---

## 4. Áp vào app thật (Next.js) — vẫn đúng 5 việc đó

Làm tay:

```bash
# 1. Node 24
mkdir /app && cd /app
# 2-3. code + danh sách thư viện
cp package.json pnpm-lock.yaml pnpm-workspace.yaml ./
pnpm install
cp -r src public prisma next.config.ts tsconfig.json postcss.config.mjs ./
# 4. build (cần sinh Prisma Client trước)
export DATABASE_URL="postgresql://fake"   # prisma cần biến này mới chạy
pnpm exec prisma generate
pnpm build
# 5. chạy
pnpm start
```

Dịch sang Dockerfile — **chính là file naive bạn đã viết**:

```dockerfile
FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
ENV DATABASE_URL="postgresql://postgres:postgres@db:5432/postgres"
RUN pnpm exec prisma generate     # phải TRƯỚC pnpm build
RUN pnpm build
CMD ["pnpm", "start"]
```

Hai điểm chỉ riêng app này:

- **`prisma generate` trước `pnpm build`**: `next build` cần Prisma Client đã tồn tại. Sai thứ tự → build fail.
- **`ENV DATABASE_URL`**: `src/lib/prisma.ts` ném lỗi nếu thiếu biến này, mà `next build` có import file đó → thiếu là build chết. Giá trị giả là "mồi".

Không có gì mới. Vẫn là: nền → thư mục → code → cài → build → chạy.

---

## 5. Production: 2 căn bếp (multi-stage)

Bản naive để **mọi thứ** trong image cuối: source `.ts`, devDependencies, build cache → 2.17GB.

Cách sửa: chia làm 2 phòng.

```
BUILDER (bếp)                      RUNNER (bàn ăn)
dao, thớt, nguyên liệu      →      chỉ đĩa thức ăn đã nấu
node, pnpm, devDeps,               server.js + node_modules
source TS, .next đầy đủ            đã trace (38MB) + .next/static + public
```

Trong Dockerfile, mỗi phòng là một `FROM ... AS tên`:

```dockerfile
FROM node:24-alpine AS builder
# ... cài + build như trên ...

FROM node:24-alpine AS runner
# chỉ COPY những gì đã nấu xong từ builder
```

Điểm mấu chốt: **`COPY --from=builder`** — chỉ bê đồ đã nấu sang, không bê cả bếp.

Và vì `next.config.ts` có `output: "standalone"`, `next build` đã tự gói sẵn một `server.js` + `node_modules` tối thiểu (38MB) trong `.next/standalone`. Nên runner **không cần `pnpm install`**.

Nhưng standalone **không tự có** 2 thứ này, phải copy tay:

```
.next/standalone  →  /app              (server.js + node_modules)
public            →  /app/public
.next/static      →  /app/.next/static
```

rồi `CMD ["node", "server.js"]`.

---

## 6. Ba câu hỏi cho mỗi file và mỗi biến

| Câu hỏi | Trả lời bằng | Ví dụ |
|---|---|---|
| Cần **lúc build**? | `COPY` / `ARG` | `prisma/schema.prisma`, `NEXT_PUBLIC_*` |
| Cần **lúc chạy**? | `ENV` / `-e` / `--env-file` | `DATABASE_URL`, `SUPABASE_SECRET_KEY` |
| **Không** được vào image cuối? | multi-stage | devDeps, source TS, URL giả |

Phân biệt `ARG` và `ENV`:

- `ARG` = biến **chỉ có lúc build** (truyền bằng `--build-arg`).
- `ENV` = biến **có cả lúc build và lúc chạy** (truyền bằng `-e`).

Vì sao quan trọng: `NEXT_PUBLIC_*` bị **dán cứng vào JS lúc build**. Nên `docker run -e NEXT_PUBLIC_...` **không cứu được** app đã build thiếu biến. Phải truyền lúc build.

---

## 7. Bốn lỗi hay gặp

1. **`COPY . .` trước `install`** → sửa 1 file là cài lại 823MB.
2. **Liệt kê thư viện trong Dockerfile** → sai. Chỉ copy `package.json` + lockfile, để pnpm đọc.
3. **Nhầm build với run** → biến `NEXT_PUBLIC_*` truyền sai thời điểm.
4. **Quên `USER node`** → container chạy `root`.

Kiểm nhanh sau khi build:

```bash
docker run --rm --entrypoint id <image>       # mong đợi: không phải uid=0
docker images <image>                          # size
```

---

## 8. Lab B — thấy `CACHED` bằng mắt (20 giây)

```bash
mkdir -p /tmp/lab3 && cd /tmp/lab3
echo '{}' > package.json && echo 'source' > app.txt
```

**Sai:**

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY . .
RUN echo "giả lập install" && sleep 3
CMD ["node","-e","console.log('chạy')"]
```

```bash
docker build -t lab-sai .
echo 'sửa' >> app.txt
docker build -t lab-sai .     # vẫn sleep 3s ← install chạy lại
```

**Đúng:**

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN echo "giả lập install" && sleep 3
COPY . .
CMD ["node","-e","console.log('chạy')"]
```

```bash
docker build -t lab-dung .
echo 'sửa nữa' >> app.txt
docker build -t lab-dung .    # CACHED, 0s ✅
```

---

## 9. Tự kiểm

1. React 19.2.4 → 20: sửa file nào? Dockerfile có đổi không?
2. `RUN pnpm install` xong, `node_modules` nằm ở đâu **trong image**? Vì sao `docker run` mất ~1 giây thay vì cài lại?
3. Vì sao `pnpm install` phải đặt **sau** `COPY package.json` nhưng **trước** `COPY . .`?

> Trả lời được 3 câu này là bạn hiểu gốc.

---

## Đọc tiếp

- [`dockerignore-tutorial.md`](./dockerignore-tutorial.md) — file nào được gửi vào context
- [`dockerfile-naive-tutorial.md`](./dockerfile-naive-tutorial.md) — bản naive + 4 lỗi thực tế khi build
