"use client";

import React from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import type { AdminUserSummary } from "@/lib/user-types";

interface DeleteUserConfirmModalProps {
  user: AdminUserSummary | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
}

export default function DeleteUserConfirmModal({
  user,
  onClose,
  onConfirm,
  loading,
}: DeleteUserConfirmModalProps) {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <AlertTriangle className="h-7 w-7" />
          </div>

          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Xoá người dùng?
          </h3>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Tài khoản sẽ bị xoá vĩnh viễn khỏi Supabase và không thể đăng nhập
            lại. Hành động này không thể hoàn tác.
          </p>

          <div className="mt-4 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-left dark:border-zinc-800 dark:bg-zinc-800/50">
            <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {user.email}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {user.role === "admin" ? "Quản trị viên" : "Người dùng"}
            </p>
          </div>

          <div className="mt-5 flex w-full gap-2">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Huỷ
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang xoá...
                </>
              ) : (
                "Xoá vĩnh viễn"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
