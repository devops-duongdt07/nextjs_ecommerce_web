"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import CreateUserModal from "./CreateUserModal";
import DeleteUserConfirmModal from "./DeleteUserConfirmModal";
import type { AdminUserSummary } from "@/lib/user-types";

type Toast = { message: string; type: "success" | "error" } | null;

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function UserManagerClient() {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<Toast>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<AdminUserSummary | null>(
    null,
  );
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      window.setTimeout(() => setToast(null), 4000);
    },
    [],
  );

  const requestUsers = useCallback(async (): Promise<AdminUserSummary[]> => {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Không thể tải danh sách người dùng.");
    }

    return data.users as AdminUserSummary[];
  }, []);

  useEffect(() => {
    let ignore = false;

    requestUsers()
      .then((list) => {
        if (!ignore) setUsers(list);
      })
      .catch((error: Error) => {
        if (!ignore) showToast(error.message, "error");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [requestUsers, showToast]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      setUsers(await requestUsers());
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Không thể kết nối tới máy chủ.",
        "error",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return users;
    return users.filter((user) => user.email.toLowerCase().includes(keyword));
  }, [search, users]);

  const adminCount = users.filter((user) => user.role === "admin").length;

  const handleCreated = (user: AdminUserSummary) => {
    setUsers((current) =>
      [...current, user].sort((a, b) => {
        if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
        return a.email.localeCompare(b.email);
      }),
    );
    showToast(`Đã tạo tài khoản ${user.email}`);
  };

  const handleToggleRole = async (user: AdminUserSummary) => {
    const nextRole = user.role === "admin" ? "user" : "admin";
    setBusyUserId(user.id);

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await response.json();

      if (!response.ok) {
        showToast(data.error ?? "Không thể cập nhật vai trò.", "error");
        return;
      }

      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? { ...item, role: nextRole } : item,
        ),
      );
      showToast(
        nextRole === "admin"
          ? `Đã cấp quyền quản trị cho ${user.email}. Người dùng sẽ được đăng xuất để đăng nhập lại.`
          : `Đã thu hồi quyền quản trị của ${user.email}. Người dùng sẽ được đăng xuất để đăng nhập lại.`,
      );
    } catch {
      showToast("Không thể kết nối tới máy chủ.", "error");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setDeleteLoading(true);

    try {
      const response = await fetch(`/api/admin/users/${deletingUser.id}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) {
        showToast(data.error ?? "Không thể xoá người dùng.", "error");
        return;
      }

      setUsers((current) =>
        current.filter((item) => item.id !== deletingUser.id),
      );
      showToast(`Đã xoá tài khoản ${deletingUser.email}`);
      setDeletingUser(null);
    } catch {
      showToast("Không thể kết nối tới máy chủ.", "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50/50 pb-16 dark:bg-zinc-950">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-zinc-900 px-5 py-3.5 text-sm font-medium text-white shadow-2xl animate-in slide-in-from-bottom dark:bg-white dark:text-zinc-900">
          {toast.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 dark:text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-400 dark:text-red-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quản lý sản phẩm
            </Link>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100">
              Quản lý người dùng
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {users.length} tài khoản
              </span>
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
              Tạo tài khoản đăng nhập, cấp hoặc thu hồi quyền quản trị.{" "}
              {adminCount} quản trị viên.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              title="Làm mới danh sách"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Thêm người dùng</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Search */}
        <div className="relative mb-5 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo email..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 outline-none transition-all placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-950"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-zinc-200 bg-white py-20 dark:border-zinc-800 dark:bg-zinc-900">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <Users className="mx-auto h-10 w-10 text-zinc-300 dark:text-zinc-600" />
            <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {search ? "Không tìm thấy người dùng phù hợp" : "Chưa có người dùng nào"}
            </p>
            {!search && (
              <button
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                <UserPlus className="h-4 w-4" />
                Tạo tài khoản đầu tiên
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs md:block dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:bg-zinc-800/50 dark:text-zinc-400">
                  <tr>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Vai trò</th>
                    <th className="px-5 py-3">Trạng thái</th>
                    <th className="px-5 py-3">Đăng nhập gần nhất</th>
                    <th className="px-5 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredUsers.map((user) => {
                    const isBusy = busyUserId === user.id;
                    return (
                      <tr
                        key={user.id}
                        className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-bold text-white">
                              {user.email.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                                {user.email}
                              </p>
                              <p className="text-xs text-zinc-400">
                                Tạo {formatDateTime(user.createdAt)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {user.role === "admin" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Quản trị viên
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              Người dùng
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {user.confirmed ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              <BadgeCheck className="h-4 w-4" />
                              Đã xác thực
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                              Chưa xác thực
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-zinc-500 dark:text-zinc-400">
                          {formatDateTime(user.lastSignInAt)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {user.isSelf && (
                              <span className="rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-bold uppercase text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300">
                                Bạn
                              </span>
                            )}
                            <button
                              onClick={() => handleToggleRole(user)}
                              disabled={
                                isBusy ||
                                (user.isSelf && user.role === "admin")
                              }
                              className="rounded-lg border border-zinc-200 p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                              title={
                                user.isSelf && user.role === "admin"
                                  ? "Không thể tự hạ quyền chính mình"
                                  : user.role === "admin"
                                    ? "Thu hồi quyền quản trị"
                                    : "Cấp quyền quản trị"
                              }
                              aria-label={
                                user.role === "admin"
                                  ? `Thu hồi quyền quản trị của ${user.email}`
                                  : `Cấp quyền quản trị cho ${user.email}`
                              }
                            >
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : user.role === "admin" ? (
                                <ShieldOff className="h-4 w-4" />
                              ) : (
                                <ShieldCheck className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              onClick={() => setDeletingUser(user)}
                              disabled={isBusy || user.isSelf}
                              className="rounded-lg border border-zinc-200 p-2 text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                              title={
                                user.isSelf
                                  ? "Không thể xoá tài khoản đang đăng nhập"
                                  : `Xoá ${user.email}`
                              }
                              aria-label={`Xoá ${user.email}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {filteredUsers.map((user) => {
                const isBusy = busyUserId === user.id;
                return (
                  <div
                    key={user.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-bold text-white">
                          {user.email.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {user.email}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {user.lastSignInAt
                              ? `Đăng nhập ${formatDateTime(user.lastSignInAt)}`
                              : "Chưa đăng nhập lần nào"}
                          </p>
                        </div>
                      </div>
                      {user.isSelf && (
                        <span className="rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-bold uppercase text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300">
                          Bạn
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {user.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Quản trị viên
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          Người dùng
                        </span>
                      )}
                      {user.confirmed && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <BadgeCheck className="h-4 w-4" />
                          Đã xác thực
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => handleToggleRole(user)}
                        disabled={isBusy || (user.isSelf && user.role === "admin")}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        {user.role === "admin" ? (
                          <ShieldOff className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        {user.role === "admin" ? "Thu hồi quyền" : "Cấp quyền"}
                      </button>
                      <button
                        onClick={() => setDeletingUser(user)}
                        disabled={isBusy || user.isSelf}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-40 dark:border-zinc-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xoá
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {isCreateOpen && (
        <CreateUserModal
          onClose={() => setIsCreateOpen(false)}
          onCreated={handleCreated}
        />
      )}

      <DeleteUserConfirmModal
        user={deletingUser}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
      />
    </div>
  );
}
