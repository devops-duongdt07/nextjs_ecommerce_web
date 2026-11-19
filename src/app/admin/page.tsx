import { Suspense } from "react";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";
import AdminAccessDenied from "@/components/admin/AdminAccessDenied";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản Trị Sản Phẩm | VIBECART Admin",
  description: "Trang quản trị sản phẩm, chỉnh sửa, thêm mới và xoá hàng hoá hệ thống VIBECART.",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  // Chưa đăng nhập → requireAdmin tự redirect về /login.
  // Đã đăng nhập nhưng không có role admin → hiển thị 403.
  const admin = await requireAdmin();

  if (!admin) {
    const currentUser = await getCurrentUser();
    return <AdminAccessDenied email={currentUser?.email} />;
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center p-12">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
        </div>
      }
    >
      <AdminDashboardClient />
    </Suspense>
  );
}
