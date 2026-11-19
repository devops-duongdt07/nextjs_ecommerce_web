import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

/**
 * Supabase client cho Server Component / Route Handler / Proxy.
 * Phải tạo mới cho mỗi request — không cache/không dùng chung giữa các request.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = getSupabaseConfig();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component không được ghi cookie. Việc refresh session
          // đã được xử lý trong src/proxy.ts.
        }
      },
    },
  });
}
