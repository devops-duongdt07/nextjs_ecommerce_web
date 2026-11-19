import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/redirect";

/**
 * Nhận link trong email (magic link / đặt lại mật khẩu) từ Supabase.
 * Supabase gửi kèm `code` (PKCE) → đổi thành session cookie rồi chuyển tiếp.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeRedirectPath(
    searchParams.get("next"),
    "/reset-password",
  );

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=auth-callback`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth-callback`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
