/**
 * Cấu hình Supabase dùng chung cho client và server.
 * Chỉ dùng biến NEXT_PUBLIC_* để có thể chạy ở client bundle.
 */

/**
 * Chuẩn hoá URL project: bỏ khoảng trắng, dấu "/" cuối và hậu tố REST
 * (một số nơi copy nhầm `.../rest/v1/` từ trang API settings — nếu giữ nguyên
 * thì Supabase Auth sẽ gọi sai endpoint `/rest/v1/auth/v1/token`).
 */
export function normalizeSupabaseUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/, "");
}

export function getSupabaseConfig() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!rawUrl || !key) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY trong .env",
    );
  }

  return { url: normalizeSupabaseUrl(rawUrl), key: key.trim() };
}
