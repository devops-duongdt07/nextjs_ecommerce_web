import { createClient } from "@supabase/supabase-js";
import { normalizeSupabaseUrl } from "./config";

/**
 * Supabase client dùng SECRET KEY (service role) — bỏ qua RLS, quản lý user.
 *
 * CHỈ được import trong route handler / server code. Tuyệt đối không import
 * từ Client Component vì sẽ làm lộ secret key ra trình duyệt.
 */
export function createAdminClient() {
  const rawUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!rawUrl || !secretKey) {
    throw new Error(
      "Thiếu SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong .env để quản lý người dùng.",
    );
  }

  return createClient(normalizeSupabaseUrl(rawUrl), secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function hasAdminCredentials(): boolean {
  return Boolean(
    (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      process.env.SUPABASE_SECRET_KEY,
  );
}
