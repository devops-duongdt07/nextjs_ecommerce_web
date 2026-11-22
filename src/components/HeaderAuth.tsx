"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  ReceiptText,
  User,
  UserRound,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthState = {
  email: string;
  name: string;
  isAdmin: boolean;
} | null;

/**
 * Trạng thái đăng nhập hiển thị trên Header.
 * Chỉ phục vụ UI — phân quyền thật nằm ở server (src/lib/auth.ts).
 */
export default function HeaderAuth({
  variant = "desktop",
}: {
  variant?: "desktop" | "mobile";
}) {
  const router = useRouter();
  const [user, setUser] = useState<AuthState>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const readSession = (sessionUser: {
      email?: string;
      user_metadata?: Record<string, unknown>;
      app_metadata?: Record<string, unknown>;
    } | null) => {
      if (!active) return;
      setUser(
        sessionUser
          ? {
              email: sessionUser.email ?? "",
              name:
                typeof sessionUser.user_metadata?.full_name === "string"
                  ? sessionUser.user_metadata.full_name
                  : "",
              isAdmin: sessionUser.app_metadata?.role === "admin",
            }
          : null,
      );
      setLoading(false);
    };

    // getSession đọc cookie cục bộ (không gọi mạng) — đủ cho mục đích hiển thị.
    supabase.auth.getSession().then(({ data }) => {
      readSession(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        readSession(session?.user ?? null);
      },
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Đóng dropdown khi click ra ngoài.
  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    router.refresh();
  };

  const displayName = user?.name?.trim() || user?.email || "";
  const initial = displayName ? displayName.charAt(0).toUpperCase() : "?";

  if (variant === "mobile") {
    return (
      <div className="mt-1 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        {loading ? null : user ? (
          <div className="flex flex-col gap-1">
            <p className="px-3 text-xs text-zinc-500 dark:text-zinc-400">
              Đăng nhập với <span className="font-medium">{user.email}</span>
            </p>
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            >
              <UserRound className="h-4 w-4" />
              Tài khoản của tôi
            </Link>
            <Link
              href="/account/orders"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            >
              <ReceiptText className="h-4 w-4" />
              Đơn hàng của tôi
            </Link>
            {user.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              >
                <LayoutDashboard className="h-4 w-4" />
                Trang quản trị
              </Link>
            )}
            {user.isAdmin && (
              <Link
                href="/admin/users"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              >
                <Users className="h-4 w-4" />
                Quản lý người dùng
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập
          </Link>
        )}
      </div>
    );
  }

  if (loading) {
    return <div className="h-9 w-9" aria-hidden />;
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="flex items-center gap-2 rounded-full p-2 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
        aria-label="Đăng nhập"
        title="Đăng nhập"
      >
        <LogIn className="h-5 w-5" />
      </Link>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-bold text-white transition-opacity hover:opacity-90"
        aria-label={`Tài khoản: ${user.email}`}
        aria-expanded={open}
        title={displayName}
      >
        {initial || <User className="h-4 w-4" />}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
            {user.name && (
              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {user.name}
              </p>
            )}
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              {user.email}
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {user.isAdmin ? "Quản trị viên" : "Người dùng"}
            </p>
          </div>

          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <UserRound className="h-4 w-4" />
            Tài khoản của tôi
          </Link>

          <Link
            href="/account/orders"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ReceiptText className="h-4 w-4" />
            Đơn hàng của tôi
          </Link>

          {user.isAdmin && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <LayoutDashboard className="h-4 w-4" />
              Trang quản trị
            </Link>
          )}

          {user.isAdmin && (
            <Link
              href="/admin/users"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <Users className="h-4 w-4" />
              Quản lý người dùng
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
