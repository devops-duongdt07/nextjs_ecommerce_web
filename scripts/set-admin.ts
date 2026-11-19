/**
 * Cấp/thu hồi quyền quản trị cho một tài khoản Supabase.
 *
 * Cách dùng:
 *   pnpm admin:grant admin@vibecart.vn          # cấp role = admin
 *   pnpm admin:grant admin@vibecart.vn none     # thu hồi quyền
 *
 * Script dùng SUPABASE_SECRET_KEY (service role) nên chỉ chạy ở máy local/CI,
 * tuyệt đối không import file này vào code chạy trên browser.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: [".env.local", ".env"] });

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = (process.argv[3] ?? "admin").trim();

  if (!email) {
    console.error("Cách dùng: pnpm admin:grant <email> [role|none]");
    process.exit(1);
  }

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    console.error(
      "Thiếu SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong .env / .env.local",
    );
    process.exit(1);
  }

  const admin = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (error) {
    console.error("Không đọc được danh sách user:", error.message);
    process.exit(1);
  }

  const user = data.users.find((item) => item.email?.toLowerCase() === email);

  if (!user) {
    console.error(
      `Không tìm thấy tài khoản "${email}". Tạo user trong Supabase Dashboard → Authentication → Users trước.`,
    );
    process.exit(1);
  }

  const isRevoke = role === "none";
  const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
    app_metadata: {
      ...user.app_metadata,
      role: isRevoke ? null : role,
    },
  });

  if (updateError) {
    console.error("Không cập nhật được role:", updateError.message);
    process.exit(1);
  }

  console.log(
    isRevoke
      ? `Đã thu hồi quyền của ${email}.`
      : `Đã cấp role "${role}" cho ${email}.`,
  );
  console.log(
    "Lưu ý: user cần đăng xuất rồi đăng nhập lại để JWT nhận role mới.",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
