import { Suspense } from "react";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản Trị Sản Phẩm | VIBECART Admin",
  description: "Trang quản trị sản phẩm, chỉnh sửa, thêm mới và xoá hàng hoá hệ thống VIBECART.",
};

export default function AdminPage() {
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
