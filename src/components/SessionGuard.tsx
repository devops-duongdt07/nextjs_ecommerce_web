"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Đọc role từ payload JWT (role tại thời điểm token được cấp). */
function roleFromAccessToken(token: string): string | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(normalized));
    return json?.app_metadata?.role ?? null;
  } catch {
    return null;
  }
}

const CHECK_INTERVAL_MS = 60_000;

/**
 * Phát hiện session "cũ" sau khi admin đổi vai trò của user:
 * JWT trong cookie vẫn chứa role cũ, còn getUser() trả role mới từ DB.
 * Khi lệch nhau → đăng xuất và yêu cầu đăng nhập lại để nhận JWT mới.
 */
export default function SessionGuard() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    const check = async () => {
      if (cancelled || document.visibilityState !== "visible") return;

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const session = sessionData.session;
        if (!session) return;

        const tokenRole = roleFromAccessToken(session.access_token);
        const { data: userData, error } = await supabase.auth.getUser();

        if (cancelled || error || !userData.user) return;

        const freshRole = userData.user.app_metadata?.role ?? null;
        if (tokenRole === freshRole) return;

        // Vai trò đã thay đổi trong lúc đang đăng nhập → buộc đăng nhập lại.
        await supabase.auth.signOut();
        router.replace("/login?notice=role-changed");
        router.refresh();
      } catch {
        // Lỗi mạng tạm thời: bỏ qua, lần kiểm tra sau sẽ thử lại.
      }
    };

    void check();

    const interval = window.setInterval(check, CHECK_INTERVAL_MS);
    const onFocus = () => void check();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void check();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname, router]);

  return null;
}
