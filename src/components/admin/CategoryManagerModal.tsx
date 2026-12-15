"use client";

import React, { useState } from "react";
import { X, Plus, Trash2, Layers, AlertCircle, CheckCircle2, Loader2, Package } from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  productCount?: number;
}

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryItem[];
  onCategoriesUpdated: () => void;
}

export default function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  onCategoriesUpdated,
}: CategoryManagerModalProps) {
  const [newCatName, setNewCatName] = useState("");
  const [newCatId, setNewCatId] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!newCatName.trim()) {
      setError("Vui lòng nhập tên danh mục.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCatName.trim(),
          id: newCatId.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo danh mục.");
      }

      setSuccess(`Đã tạo thành công danh mục "${data.name}"!`);
      setNewCatName("");
      setNewCatId("");
      onCategoriesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi tạo danh mục.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (cat: CategoryItem) => {
    if (cat.productCount && cat.productCount > 0) {
      setError(
        `Không thể xoá danh mục "${cat.name}" vì đang có ${cat.productCount} sản phẩm.`
      );
      return;
    }

    if (!confirm(`Bạn có chắc chắn muốn xoá danh mục "${cat.name}"?`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    setDeletingId(cat.id);

    try {
      const res = await fetch(`/api/categories/${cat.id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể xoá danh mục.");
      }

      setSuccess(`Đã xoá danh mục "${cat.name}" thành công.`);
      onCategoriesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi xoá danh mục.");
    } finally {
      setDeletingId(null);
    }
  };

  const pureCategories = categories.filter((c) => c.id !== "all");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm transition-all animate-in fade-in">
      <div className="relative w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl bg-white shadow-2xl dark:bg-zinc-900 dark:border dark:border-zinc-800">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Quản Lý Danh Mục Sản Phẩm
              </h2>
              <p className="text-xs text-zinc-500">
                Tạo mới danh mục ngành hàng hoặc dọn dẹp các danh mục không sử dụng.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Notification Messages */}
          {error && (
            <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Form Tạo danh mục mới */}
          <form
            onSubmit={handleCreateCategory}
            className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-3 dark:border-zinc-800/80 dark:bg-zinc-800/40"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Thêm Danh Mục Mới
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Tên danh mục <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ví dụ: Đồ gia dụng, Sách, Mỹ phẩm..."
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Mã Slug <span className="text-zinc-400 font-normal">(tự tạo nếu để trống)</span>
                </label>
                <input
                  type="text"
                  value={newCatId}
                  onChange={(e) => setNewCatId(e.target.value)}
                  placeholder="do-gia-dung"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={loading || !newCatName.trim()}
                className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50 dark:bg-violet-500 dark:hover:bg-violet-600"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang tạo...</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tạo danh mục</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Danh sách danh mục hiện có */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Danh sách danh mục ({pureCategories.length})
            </h3>

            <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white overflow-hidden dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {pureCategories.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-400">
                  Chưa có danh mục nào. Hãy tạo danh mục đầu tiên!
                </div>
              ) : (
                pureCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between p-3.5 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                          {cat.name}
                        </span>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-mono text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                          {cat.id}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-zinc-400">
                        <Package className="h-3.5 w-3.5" />
                        <span>{cat.productCount ?? 0} sản phẩm</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      disabled={deletingId === cat.id}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      title={
                        cat.productCount && cat.productCount > 0
                          ? `Không thể xoá danh mục có ${cat.productCount} sản phẩm`
                          : "Xoá danh mục này"
                      }
                    >
                      {deletingId === cat.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-red-500" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-zinc-100 bg-zinc-50/50 px-6 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
