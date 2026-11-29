# Tutorial: Dockerfile "ngây thơ" (bước 1 của lộ trình tối ưu)

Mục tiêu của bước này **không phải** ra một image tốt. Mục tiêu là ra một image **chạy được**, cố tình dở, rồi đo xem nó dở ở đâu. Không có bản dở thì không có gì để tối ưu.

> Điều kiện tiên quyết: `.dockerignore` đã đúng — xem [`dockerignore-tutorial.md`](./dockerignore-tutorial.md).
> Nếu `.dockerignore` còn ignore `next.config.ts` / `tsconfig.json` thì build sẽ fail vì lý do **sai**, không học được gì.

---

## 1. "Ngây thơ" nghĩa là gì

Một Dockerfile ngây thơ có đủ 5 đặc điểm sau — mỗi cái là một lỗi kỹ thuật cố ý:

| Đặc điểm | Vì sao là lỗi |
|---|---|
| **1 stage duy nhất** | Image cuối chứa cả devDependencies, source TS, cache |
| **`COPY . .` trước `pnpm install`** | Sửa 1 file `.tsx` → cài lại toàn bộ 1.6G dependency |
| **Cài đủ dependency (kể cả dev)** | `next`, `react` cần, nhưng `eslint`, `tsx`, `@types/*`, `prisma` CLI thì không |
| **Chạy bằng user `root`** | Container bị chiếm = root trong container |
| **Không `HEALTHCHECK`, không `EXPOSE` hợp lý** | Orchestrator không biết app sống hay chết |

Cộng thêm: dùng `pnpm start` (`next start`) → buộc image phải có `node_modules`, trong khi Next đã có cơ chế `standalone` chỉ cần 43MB.

---

## 2. Viết Dockerfile

> Tự viết trước theo 5 đặc điểm trên, rồi đối chiếu mục này.

```dockerfile
# BƯỚC 1 — bản ngây thơ, cố tình chưa tối ưu
FROM node:24-alpine

WORKDIR /app

# project khai báo "packageManager": "pnpm@11.25.0" → corepack sẽ cài đúng version đó
RUN corepack enable

# ❌ cố ý: copy TẤT CẢ trước khi install
COPY . .

RUN pnpm install --frozen-lockfile

# src/lib/prisma.ts throw nếu thiếu DATABASE_URL ngay khi module được import
# (next build import module để collect page data) → cần URL giả để build qua
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"

# phải generate TRƯỚC khi build
RUN pnpm exec prisma generate

RUN pnpm build

CMD ["pnpm", "start"]
```

### Giải thích từng dòng

| Dòng | Giải thích |
|---|---|
| `FROM node:24-alpine` | Cùng major với môi trường dev (Next 16 cần Node ≥ 20.9). Alpine nhỏ (~50MB) nhưng dùng `musl` libc — đôi khi thiếu `openssl`, xem mục 4. |
| `RUN corepack enable` | `package.json` có `"packageManager": "pnpm@11.25.0"`. Corepack đọc field này và cài **đúng** version → không bị "works on my machine" do lệch pnpm. |
| `COPY . .` | ❌ Đây là dòng tệ nhất. Xem mục 5 để thấy giá của nó. |
| `pnpm install --frozen-lockfile` | `--frozen-lockfile` = CI mode: lockfile lệch `package.json` thì **fail**, không tự sửa. Bắt buộc trong Docker. |
| `ENV DATABASE_URL=...` | Không phải để kết nối DB. `src/lib/prisma.ts` throw ở module scope nếu thiếu biến này, mà `next build` có import module → không có URL là build chết. URL giả sống trong image này (vì naive là 1 stage) — bản multi-stage sẽ không để nó lọt. |
| `prisma generate` **trước** `pnpm build` | Next trace dependency ở build time; chưa generate thì `@prisma/client` rỗng → build fail hoặc runtime crash. |
| `CMD ["pnpm", "start"]` | Chạy `next start` → cần `.next/` **và** `node_modules`. Đây là lý do image phình to. |

**Vì sao dùng exec form `["pnpm", "start"]`?** Form `CMD pnpm start` chạy qua `/bin/sh -c`, nên `pnpm` là PID 1 nhưng signal (SIGTERM) không tới được Node → container mất 10s mới bị kill cứng. Exec form giảm vấn đề này (dù `pnpm` vẫn là PID 1, nên production thật thường dùng `node server.js`).

---

## 3. Build và chạy

```bash
# xem context có bị bẩn không
docker build --progress=plain -t ecommerce-naive . 2>&1 | tee /tmp/build.log | grep -iE "transferring context|ERROR"
```

Đọc 2 con số:

```
=> transferring context: 2.31MB      ← .dockerignore tốt
=> naming to ... ecommerce-naive     ← build xong
```

```bash
docker images ecommerce-naive        # ghi lại SIZE — mốc so sánh cho bước 3
docker run --rm ecommerce-naive du -sh /app/node_modules /app/.next /app/src
```

Chạy thử (env runtime phải truyền, vì `.env` đã bị `.dockerignore` loại):

```bash
docker run --rm -p 3000:3000 \
  -e DATABASE_URL="postgresql://..." \
  -e SUPABASE_URL="https://..." \
  -e SUPABASE_PUBLISHABLE_KEY="..." \
  -e SUPABASE_SECRET_KEY="..." \
  ecommerce-naive
```

Mở http://localhost:3000.

---

## 4. Bốn lỗi bạn sẽ gặp (và cách chẩn đoán)

### 4.1 `DATABASE_URL is not defined in environment variables.`

Xảy ra trong `next build`. Nguyên nhân: `.env` bị `.dockerignore` loại (đúng!), nên trong container không có biến này. Đây là **lỗi cố ý** — nó dạy bạn: secret phải đến từ **runtime**, không từ file nằm trong image.

Cách xử lý đúng cho production: dùng `--mount=type=secret` nếu build thật sự cần, hoặc `ENV` giả như trên. **Không** bỏ `.env` khỏi `.dockerignore` để "cho nhanh".

### 4.2 Build OK nhưng app lỗi Supabase trên browser

`NEXT_PUBLIC_*` được **inline vào JS bundle lúc build**, không đọc lúc runtime. Nếu build không có `NEXT_PUBLIC_SUPABASE_URL`, bundle client sẽ chứa `undefined` và auth chết — dù bạn `-e` đầy đủ khi `docker run`.

Kiểm chứng:

```bash
# build thiếu biến → tìm chuỗi đã inline trong bundle
docker run --rm ecommerce-naive sh -c "grep -ro 'https://[a-z0-9]*\.supabase\.co' /app/.next/static | head"
# không có kết quả = biến chưa được inline
```

Cách đúng: `ARG`/`ENV` lúc build cho biến `NEXT_PUBLIC_*`. Và nhớ: `NEXT_PUBLIC_*` là **công khai theo thiết kế**, còn `SUPABASE_SECRET_KEY` thì tuyệt đối không được truyền vào build.

### 4.3 `Error loading shared library libssl.so` / Prisma engine warning

Alpine dùng `musl`, thiếu `openssl`. Thêm vào Dockerfile:

```dockerfile
RUN apk add --no-cache openssl
```

Không phải lúc nào cũng cần — chỉ thêm khi log báo. Đây là minh hoạ cho việc **base image ảnh hưởng tới native dependency** (Prisma, sharp).

### 4.4 `pnpm start` báo lỗi / hành vi lạ với `output: "standalone"`

`next.config.ts` đang bật `output: "standalone"`. Ở Next 16, `next-start` **không còn** chặn `next start` khi bật standalone (đã kiểm tra `node_modules/next/dist/cli/next-start.js`), nên bản naive vẫn chạy. Nhưng nó vẫn kéo theo `node_modules` — tức là bạn đang trả tiền cho `standalone` mà không dùng.

---

## 5. Đo "cái giá của sự ngây thơ"

Ghi lại 4 số này trước khi sang bước 3:

| Chỉ số | Lệnh đo | Kỳ vọng (naive) |
|---|---|---|
| Build context | `transferring context` | ~2MB (nếu `.dockerignore` đúng) |
| Image size | `docker images` | ~1–2GB |
| Thời gian build lần 2 khi sửa 1 file `.tsx` | build lại sau khi `touch src/app/page.tsx` | **gần bằng build từ đầu** |
| Số lớp & lớp nặng nhất | `docker history ecommerce-naive` | lớp `COPY . .` + `pnpm install` nặng nhất |

Lý do chỉ số 3 tệ: thứ tự layer là

```
COPY . .            ← đổi 1 file source = layer này đổi
pnpm install        ← mọi layer sau bị invalidate
prisma generate
pnpm build
```

Chỉ cần đảo thành `COPY package.json pnpm-lock.yaml ./` → `install` → `COPY . .` là dependency được cache lại. Đó là bài học đắt nhất của Docker.

Ngoài ra, so sánh với standalone đã build sẵn trên máy bạn:

```bash
du -sh .next/standalone   # ~43MB
du -sh node_modules       # ~1.6GB
```

Image naive phải chứa cả 1.6GB đó. Image standalone chỉ cần 43MB + `.next/static` (~1.4MB) + `public` (~648KB).

---

## 6. Kiểm tra rò rỉ secret (làm ngay, đừng đợi)

```bash
docker run --rm --entrypoint sh ecommerce-naive -c 'ls -a /app | grep -i env || echo "không có file .env (tốt)"'
```

Nếu thấy `.env` → `.dockerignore` của bạn sai, và image này đang chứa DB password + `SUPABASE_SECRET_KEY`. Bài kiểm tra này rẻ hơn nhiều so với việc push lên registry rồi phát hiện.

---

## 7. Bước 3 sẽ sửa gì (preview)

| Vấn đề naive | Cách sửa ở bước 3 |
|---|---|
| 1 stage, image chứa devDeps + source | Multi-stage: `deps` → `builder` → `runner` |
| `COPY . .` trước install | Copy manifest riêng, `pnpm install` trước |
| Image ~1.6GB | `output: "standalone"` → copy `.next/standalone` + `static` + `public` |
| `pnpm start` cần `node_modules` | `CMD ["node", "server.js"]` |
| Chạy `root` | `USER node` (uid 1000 có sẵn trong image node) |
| Không healthcheck | `HEALTHCHECK` + `EXPOSE` |
| `DATABASE_URL` giả sống trong image | Chỉ tồn tại ở stage builder, không sang runner |

---

## 8. Checklist cuối bước 1

- [ ] `docker build` thành công
- [ ] `transferring context` < 10MB
- [ ] Container chạy, mở được http://localhost:3000
- [ ] Không có `.env` trong image
- [ ] Đã ghi lại **image size** và **thời gian rebuild khi sửa 1 file source**
- [ ] Đã giải thích được vì sao phải `prisma generate` trước `pnpm build`

---

## 9. Bài tập tự kiểm tra

1. Nếu đảo `COPY . .` xuống **sau** `pnpm install`, cần copy những file gì trước? Vì sao `node_modules` không được nằm trong số đó?
2. `ENV DATABASE_URL` giả trong bản naive có lọt vào image cuối không? Bản multi-stage thì sao, và vì sao?
3. App build thành công nhưng đăng nhập Supabase lỗi trên browser — kiểm tra biến nào trước?
4. Bỏ `--frozen-lockfile` thì chuyện gì xảy ra trong CI mà không xảy ra trên máy bạn?

> Đáp án nằm trong các mục 2–5. Trả lời được 4 câu này là bạn sẵn sàng viết bản multi-stage mà không cần copy.
