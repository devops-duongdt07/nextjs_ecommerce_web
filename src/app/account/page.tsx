import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import AccountProfileClient from "@/components/account/AccountProfileClient";

export const metadata: Metadata = {
  title: "Tài khoản của tôi | VIBECART",
  description: "Quản lý họ tên, mật khẩu và đơn hàng của tài khoản VIBECART.",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await requireUser("/account");
  const fullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";

  return (
    <AccountProfileClient
      email={user.email ?? ""}
      initialFullName={fullName}
      memberSince={user.created_at}
    />
  );
}
