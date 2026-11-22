import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

/**
 * Next.js 16: file `middleware.ts` đã được đổi tên thành `proxy.ts`.
 *
 * Nhiệm vụ:
 * 1. Refresh access token trong cookie (bắt buộc, vì Server Component không
 *    ghi được cookie).
 * 2. Chặn sớm người chưa đăng nhập khi vào /admin (chỉ là kiểm tra lạc quan,
 *    lớp bảo vệ thật nằm ở src/lib/auth.ts).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([name, value]) =>
          response.headers.set(name, value),
        );
      },
    },
  });

  // Bắt buộc: trigger refresh token + ghi cookie mới vào response.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");

  if (!user && isAdminRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("redirect", `${pathname}${search}`);
    return withRefreshedCookies(response, NextResponse.redirect(loginUrl));
  }

  if (user && pathname === "/login") {
    const target = request.nextUrl.clone();
    target.pathname =
      user.app_metadata?.role === "admin" ? "/admin" : "/";
    target.search = "";
    return withRefreshedCookies(response, NextResponse.redirect(target));
  }

  return response;
}

/** Giữ lại cookie session vừa được refresh khi trả về một redirect. */
function withRefreshedCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  from.headers.forEach((value, name) => {
    if (name.toLowerCase() === "cache-control") to.headers.set(name, value);
  });
  return to;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/login",
    "/forgot-password",
    "/reset-password",
  ],
};
