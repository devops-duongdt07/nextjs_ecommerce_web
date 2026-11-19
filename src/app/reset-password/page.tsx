import type { Metadata } from "next";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu | VIBECART",
  description: "Đặt mật khẩu mới cho tài khoản quản trị VIBECART.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <ResetPasswordForm />
    </div>
  );
}
