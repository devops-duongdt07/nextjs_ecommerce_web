/** Kiểu dữ liệu dùng chung giữa API và UI quản lý người dùng. */

export type UserRole = "admin" | "user";

export interface AdminUserSummary {
  id: string;
  email: string;
  role: UserRole;
  confirmed: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  /** Là tài khoản đang đăng nhập — không cho tự xoá/hạ quyền. */
  isSelf: boolean;
}

export function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "user";
}

/** Supabase lưu quyền trong app_metadata.role; mọi giá trị khác coi là user thường. */
export function roleFromAppMetadata(
  appMetadata: Record<string, unknown> | undefined,
): UserRole {
  return appMetadata?.role === "admin" ? "admin" : "user";
}
