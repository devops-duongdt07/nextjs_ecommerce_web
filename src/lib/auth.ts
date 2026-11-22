import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";

/**
 * Lấy user hiện tại từ session cookie.
 *
 * Luôn dùng `getUser()` (xác thực JWT với Supabase) thay vì `getSession()`
 * trong các quyết định phân quyền, vì cookie có thể bị giả mạo.
 * `cache` giúp mỗi request chỉ gọi Supabase một lần.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) return null;
  return user;
});

/**
 * Admin được xác định bằng app_metadata.role — chỉ server/service role mới
 * sửa được app_metadata, khác với user_metadata do người dùng tự đổi.
 */
export function isAdmin(user: User | null): boolean {
  return user?.app_metadata?.role === "admin";
}

/**
 * Dùng trong Server Component (trang /admin).
 * - Chưa đăng nhập → redirect về /login
 * - Đã đăng nhập nhưng không phải admin → trả null để trang hiển thị 403
 */
export async function requireAdmin(redirectPath = "/admin"): Promise<User | null> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(redirectPath)}`);
  }
  if (!isAdmin(user)) return null;
  return user;
}

/**
 * Dùng trong Server Component cần đăng nhập (không cần quyền admin).
 * Chưa đăng nhập → redirect về /login kèm đường dẫn quay lại.
 */
export async function requireUser(redirectPath = "/account"): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(redirectPath)}`);
  return user;
}

/**
 * Dùng trong Route Handler cần đăng nhập (không cần quyền admin).
 * Trả về Response 401 nếu chưa đăng nhập, hoặc null nếu được phép tiếp tục.
 */
export async function requireUserApi(): Promise<NextResponse | null> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Bạn cần đăng nhập để thực hiện thao tác này." },
      { status: 401 },
    );
  }
  return null;
}

/**
 * Dùng trong Route Handler. Trả về Response lỗi nếu không hợp lệ,
 * hoặc null nếu được phép tiếp tục.
 */
export async function requireAdminApi(): Promise<NextResponse | null> {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: "Bạn cần đăng nhập bằng tài khoản quản trị để thực hiện thao tác này." },
      { status: 401 },
    );
  }

  if (!isAdmin(user)) {
    return NextResponse.json(
      { error: "Tài khoản của bạn không có quyền quản trị." },
      { status: 403 },
    );
  }

  return null;
}
