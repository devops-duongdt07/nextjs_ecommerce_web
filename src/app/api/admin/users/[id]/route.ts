import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireAdminApi } from "@/lib/auth";
import { createAdminClient, hasAdminCredentials } from "@/lib/supabase/admin";
import { isUserRole, roleFromAppMetadata } from "@/lib/user-types";

function configError() {
  return NextResponse.json(
    {
      error:
        "Máy chủ chưa cấu hình SUPABASE_URL / SUPABASE_SECRET_KEY nên không quản lý được người dùng.",
    },
    { status: 500 },
  );
}

export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  if (!hasAdminCredentials()) return configError();

  try {
    const { id } = await props.params;
    const body = await request.json();

    if (!isUserRole(body.role)) {
      return NextResponse.json(
        { error: "Vai trò không hợp lệ." },
        { status: 400 },
      );
    }

    const currentUser = await getCurrentUser();
    if (currentUser?.id === id && body.role !== "admin") {
      return NextResponse.json(
        {
          error:
            "Bạn không thể tự hạ quyền quản trị của chính mình. Hãy nhờ một quản trị viên khác.",
        },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: existing, error: getError } =
      await admin.auth.admin.getUserById(id);

    if (getError || !existing.user) {
      return NextResponse.json(
        { error: "Người dùng không tồn tại." },
        { status: 404 },
      );
    }

    const { data, error } = await admin.auth.admin.updateUserById(id, {
      app_metadata: {
        ...existing.user.app_metadata,
        role: body.role,
      },
    });

    if (error) {
      console.error("Failed to update user role:", error);
      return NextResponse.json(
        { error: "Không thể cập nhật vai trò người dùng." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      user: {
        id: data.user.id,
        email: data.user.email ?? "",
        role: roleFromAppMetadata(data.user.app_metadata),
      },
    });
  } catch (error) {
    console.error("Failed to update user role:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật vai trò người dùng." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  if (!hasAdminCredentials()) return configError();

  try {
    const { id } = await props.params;
    const currentUser = await getCurrentUser();

    if (currentUser?.id === id) {
      return NextResponse.json(
        { error: "Bạn không thể xoá tài khoản đang đăng nhập." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(id);

    if (error) {
      console.error("Failed to delete user:", error);
      return NextResponse.json(
        { error: "Không thể xoá người dùng." },
        { status: 500 },
      );
    }

    return NextResponse.json({ id });
  } catch (error) {
    console.error("Failed to delete user:", error);
    return NextResponse.json(
      { error: "Không thể xoá người dùng." },
      { status: 500 },
    );
  }
}
