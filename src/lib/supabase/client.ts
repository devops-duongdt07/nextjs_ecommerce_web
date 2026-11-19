import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

/**
 * Supabase client cho Client Component (session được lưu trong cookie để
 * server đọc được). Chỉ dùng cho UI; mọi kiểm tra phân quyền phải làm ở server.
 */
export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
}
