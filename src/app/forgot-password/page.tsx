import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Quên mật khẩu | VIBECART",
  description: "Yêu cầu link đặt lại mật khẩu cho tài khoản quản trị VIBECART.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <ForgotPasswordForm />
    </div>
  );
}
