// Cấu hình Prisma CLI (migrate / db push / studio).
//
// - Nạp .env.local trước, sau đó .env (giá trị đã set sẽ không bị ghi đè).
// - Prisma 7 đã bỏ `directUrl` trong schema.prisma, nên CLI dùng `datasource.url`.
//   Với Supabase: migration phải chạy qua session-mode pooler (DIRECT_URL, cổng 5432)
//   vì transaction-mode pooler (DATABASE_URL, cổng 6543) không hỗ trợ prepared
//   statements/migration. Runtime app vẫn dùng DATABASE_URL qua driver adapter
//   trong src/lib/prisma.ts.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"] });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
