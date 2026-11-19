import Link from "next/link";
import { ShieldAlert } from "lucide-react";

/** Trang 403 dùng chung cho các khu vực quản trị. */
export default function AdminAccessDenied({ email }: { email?: string }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
          Không có quyền truy cập
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Tài khoản{" "}
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            {email}
          </span>{" "}
          không phải quản trị viên. Vui lòng đăng nhập bằng tài khoản khác.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Về trang chủ
          </Link>
          <Link
            href="/login?redirect=/admin"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-violet-500 hover:to-indigo-500"
          >
            Đăng nhập tài khoản khác
          </Link>
        </div>
      </div>
    </div>
  );
}
