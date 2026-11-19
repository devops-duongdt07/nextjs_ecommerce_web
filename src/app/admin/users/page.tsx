import type { Metadata } from "next";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import AdminAccessDenied from "@/components/admin/AdminAccessDenied";
import UserManagerClient from "@/components/admin/UserManagerClient";

export const metadata: Metadata = {
  title: "Quản Lý Người Dùng | VIBECART Admin",
  description:
    "Tạo tài khoản đăng nhập, cấp và thu hồi quyền quản trị cho người dùng VIBECART.",
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage() {
  const admin = await requireAdmin("/admin/users");

  if (!admin) {
    const currentUser = await getCurrentUser();
    return <AdminAccessDenied email={currentUser?.email} />;
  }

  return <UserManagerClient />;
}
