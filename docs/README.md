# Docs

Ghi chép học Docker cho project này. Đọc theo thứ tự:

| # | Tài liệu | Nội dung |
|---|---|---|
| 1 | [dockerfile-fundamentals.md](./dockerfile-fundamentals.md) | Dockerfile hiểu từ gốc: layer, cache, 6 instruction, build-time vs run-time, 2 lab |
| 2 | [dockerignore-tutorial.md](./dockerignore-tutorial.md) | Cách xác định file nào cần đưa vào `.dockerignore` + cách kiểm chứng |
| 3 | [dockerfile-naive-tutorial.md](./dockerfile-naive-tutorial.md) | Viết Dockerfile "ngây thơ" (1 stage) và 4 lỗi sẽ gặp |

**Số liệu mốc của project** (đo trên máy này): context 2.31MB · image naive 2.17GB · `node_modules` trong image 823.8MB · `.next` 74.7MB · `.next/standalone` 43MB.
