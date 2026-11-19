import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireAdminApi } from "@/lib/auth";
import { createAdminClient, hasAdminCredentials } from "@/lib/supabase/admin";
import {
  isUserRole,
  roleFromAppMetadata,
  type AdminUserSummary,
} from "@/lib/user-types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

function configError() {
  return NextResponse.json(
    {
      error:
        "Máy chủ chưa cấu hình SUPABASE_URL / SUPABASE_SECRET_KEY nên không quản lý được người dùng.",
    },
    { status: 500 },
  );
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  if (!hasAdminCredentials()) return configError();

  try {
    const admin = createAdminClient();
    const currentUser = await getCurrentUser();

    const { data, error } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 500,
    });

    if (error) {
      console.error("Failed to list users:", error);
      return NextResponse.json(
        { error: "Không thể tải danh sách người dùng từ Supabase." },
        { status: 502 },
      );
    }

    const users: AdminUserSummary[] = data.users
      .map((user) => ({
        id: user.id,
        email: user.email ?? "",
        role: roleFromAppMetadata(user.app_metadata),
        confirmed: Boolean(user.email_confirmed_at),
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
        isSelf: user.id === currentUser?.id,
      }))
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
        return a.email.localeCompare(b.email);
      });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Failed to list users:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách người dùng." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  if (!hasAdminCredentials()) return configError();

  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = isUserRole(body.role) ? body.role : "user";

    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { error: "Email không hợp lệ." },
        { status: 400 },
      );
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.` },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role },
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("already")) {
        return NextResponse.json(
          { error: `Email "${email}" đã có tài khoản.` },
          { status: 409 },
        );
      }
      console.error("Failed to create user:", error);
      return NextResponse.json(
        { error: `Không thể tạo tài khoản: ${error.message}` },
        { status: 400 },
      );
    }

    const user: AdminUserSummary = {
      id: data.user.id,
      email: data.user.email ?? email,
      role: roleFromAppMetadata(data.user.app_metadata),
      confirmed: Boolean(data.user.email_confirmed_at),
      createdAt: data.user.created_at,
      lastSignInAt: null,
      isSelf: false,
    };

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Failed to create user:", error);
    return NextResponse.json(
      { error: "Không thể tạo tài khoản do lỗi hệ thống." },
      { status: 500 },
    );
  }
}
