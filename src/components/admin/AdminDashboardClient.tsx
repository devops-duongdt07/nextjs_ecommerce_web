"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  ExternalLink,
  Package,
  Layers,
  Sparkles,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
  RefreshCw,
  Users,
} from "lucide-react";
import { Product } from "@/data/products";
import ProductFormModal from "./ProductFormModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import CategoryManagerModal from "./CategoryManagerModal";

type AdminCategory = { id: string; name: string; productCount?: number };

interface AdminData {
  products: Product[] | null;
  categories: AdminCategory[] | null;
}

/** Gọi API lấy sản phẩm & danh mục. Không đụng tới state của component. */
async function fetchAdminData(): Promise<AdminData> {
  const [prodRes, catRes] = await Promise.all([
    fetch("/api/products"),
    fetch("/api/categories"),
  ]);
  return {
    products: prodRes.ok ? await prodRes.json() : null,
    categories: catRes.ok ? await catRes.json() : null,
  };
}

export default function AdminDashboardClient() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [filterFeatured, setFilterFeatured] = useState<"all" | "featured" | "standard">("all");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc" | "name">("newest");

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Cập nhật state từ kết quả API (gọi trong callback .then, không chạy đồng bộ trong effect)
  const applyAdminData = (data: AdminData) => {
    if (data.products) setProducts(data.products);
    if (data.categories) setCategories(data.categories);
  };

  const handleLoadError = (err: unknown) => {
    console.error("Failed to load admin data:", err);
    showToast("Không thể tải dữ liệu sản phẩm từ máy chủ", "error");
  };

  const finishLoading = () => {
    setLoading(false);
    setRefreshing(false);
  };

  // Nút "Làm mới" / sau khi đổi danh mục: hiện spinner refresh rồi tải lại
  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    await fetchAdminData().then(applyAdminData, handleLoadError).finally(finishLoading);
  };

  // Lần tải đầu (`loading` đã là true từ useState). Chỉ chạy một lần khi mount.
  useEffect(() => {
    fetchAdminData().then(applyAdminData, handleLoadError).finally(finishLoading);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filtered & Sorted products
  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        // Search filter
        const matchSearch =
          searchQuery === "" ||
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.description.toLowerCase().includes(searchQuery.toLowerCase());

        // Category filter
        const matchCategory =
          selectedCategory === "all" || product.category === selectedCategory;

        // Featured filter
        const matchFeatured =
          filterFeatured === "all" ||
          (filterFeatured === "featured" && product.featured) ||
          (filterFeatured === "standard" && !product.featured);

        return matchSearch && matchCategory && matchFeatured;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        if (sortBy === "name") return a.name.localeCompare(b.name);
        return 0; // Default order
      });
  }, [products, searchQuery, selectedCategory, filterFeatured, sortBy]);

  // Statistics calculation
  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalCategories = categories.filter((c) => c.id !== "all").length;
    const totalFeatured = products.filter((p) => p.featured).length;
    const avgPrice =
      totalProducts > 0
        ? Math.round(products.reduce((acc, p) => acc + p.price, 0) / totalProducts)
        : 0;

    return {
      totalProducts,
      totalCategories,
      totalFeatured,
      avgPrice,
    };
  }, [products, categories]);

  // CRUD callbacks
  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setIsFormModalOpen(true);
  };

  const handleFormSuccess = (savedProduct: Product, isEdit: boolean) => {
    if (isEdit) {
      setProducts((prev) =>
        prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
      );
      showToast(`Đã cập nhật sản phẩm "${savedProduct.name}" thành công!`);
    } else {
      setProducts((prev) => [savedProduct, ...prev]);
      showToast(`Đã thêm mới sản phẩm "${savedProduct.name}" thành công!`);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/products/${deletingProduct.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Không thể xoá sản phẩm");
      }

      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      showToast(`Đã xoá sản phẩm "${deletingProduct.name}" thành công!`);
      setDeletingProduct(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lỗi khi xoá sản phẩm", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const getCategoryName = (catId: string) => {
    const found = categories.find((c) => c.id === catId);
    return found ? found.name : catId;
  };

  return (
    <div className="min-h-screen bg-zinc-50/50 pb-16 dark:bg-zinc-950">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-zinc-900 px-5 py-3.5 text-sm font-medium text-white shadow-2xl transition-all animate-in slide-in-from-bottom dark:bg-white dark:text-zinc-900">
          {toast.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 dark:text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-400 dark:text-red-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Admin Top Header */}
      <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                Admin Center
              </span>
              <span className="text-xs text-zinc-400">v1.0</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100">
              Quản Trị Sản Phẩm
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              Quản lý toàn bộ danh mục hàng hoá, thêm mới, sửa đổi thông tin và phân loại sản phẩm.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing || loading}
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-700 shadow-xs hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-semibold text-violet-700 shadow-xs hover:bg-violet-100 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-900/50"
              title="Quản lý danh mục sản phẩm"
            >
              <Layers className="h-4 w-4" />
              <span>Quản lý danh mục</span>
            </button>

            <Link
              href="/admin/users"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              title="Quản lý người dùng"
            >
              <Users className="h-4 w-4" />
              <span className="hidden lg:inline">Người dùng</span>
            </Link>

            <button
              onClick={handleOpenCreateModal}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm sản phẩm mới</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* KPI Stats Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-6">
          <div className="flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Tổng sản phẩm
              </p>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                {stats.totalProducts}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Danh mục
              </p>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                {stats.totalCategories}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Nổi bật (Featured)
              </p>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                {stats.totalFeatured}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Giá trung bình
              </p>
              <h3 className="text-xl font-black text-zinc-900 dark:text-zinc-100">
                {stats.avgPrice.toLocaleString("vi-VN")} ₫
              </h3>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="mt-8 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm sản phẩm theo tên, mô tả..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 py-2.5 pl-10 pr-4 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-100 dark:focus:bg-zinc-800"
              />
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Category Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-zinc-400" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 outline-none focus:border-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <option value="all">Tất cả danh mục</option>
                  {categories
                    .filter((c) => c.id !== "all")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Featured Filter */}
              <select
                value={filterFeatured}
                onChange={(e) => setFilterFeatured(e.target.value as typeof filterFeatured)}
                className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 outline-none focus:border-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="featured">Chỉ sản phẩm nổi bật</option>
                <option value="standard">Sản phẩm thường</option>
              </select>

              {/* Sort By */}
              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 text-zinc-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 outline-none focus:border-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="price-asc">Giá tăng dần</option>
                  <option value="price-desc">Giá giảm dần</option>
                  <option value="name">Tên A-Z</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-16 text-zinc-400">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
              <p className="mt-4 text-sm font-medium">Đang tải danh sách sản phẩm...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
                <Package className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-zinc-800 dark:text-zinc-200">
                Không tìm thấy sản phẩm nào
              </h3>
              <p className="mt-1 max-w-sm text-sm text-zinc-500">
                Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm, hoặc thêm mới sản phẩm đầu tiên.
              </p>
              <button
                onClick={handleOpenCreateModal}
                className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" /> Thêm sản phẩm ngay
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50">
                  <tr>
                    <th className="px-6 py-4">Sản phẩm</th>
                    <th className="px-6 py-4">Danh mục</th>
                    <th className="px-6 py-4">Giá bán</th>
                    <th className="px-6 py-4">Phân loại</th>
                    <th className="px-6 py-4">Trạng thái</th>
                    <th className="px-6 py-4 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredProducts.map((product) => {
                    const hasDiscount =
                      product.originalPrice && product.originalPrice > product.price;
                    const discountPercent = hasDiscount
                      ? Math.round(
                          ((product.originalPrice! - product.price) / product.originalPrice!) * 100
                        )
                      : 0;

                    return (
                      <tr
                        key={product.id}
                        className="group transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                      >
                        {/* Product info */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800">
                              {product.images && product.images[0] ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                />
                              ) : null}
                            </div>
                            <div className="min-w-0 max-w-xs">
                              <p className="truncate font-bold text-zinc-900 dark:text-zinc-100">
                                {product.name}
                              </p>
                              <p className="truncate text-xs text-zinc-500">
                                ID: {product.id}
                              </p>
                              {product.rating && (
                                <p className="mt-0.5 text-xs text-amber-500">
                                  ★ {product.rating.rate} ({product.rating.count} đánh giá)
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-6 py-4">
                          <span className="inline-flex rounded-lg bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {getCategoryName(product.category)}
                          </span>
                        </td>

                        {/* Price */}
                        <td className="px-6 py-4">
                          <div className="font-bold text-zinc-900 dark:text-zinc-100">
                            {product.price.toLocaleString("vi-VN")} ₫
                          </div>
                          {hasDiscount && (
                            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                              <span className="line-through">
                                {product.originalPrice?.toLocaleString("vi-VN")} ₫
                              </span>
                              <span className="rounded bg-rose-100 px-1 py-0.5 font-semibold text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                                -{discountPercent}%
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Sizes & Colors preview */}
                        <td className="px-6 py-4">
                          <div className="space-y-1.5">
                            {/* Sizes */}
                            {product.sizes && product.sizes.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {product.sizes.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-zinc-400">Không có size</span>
                            )}

                            {/* Colors */}
                            {product.colors && product.colors.length > 0 && (
                              <div className="flex items-center gap-1">
                                {product.colors.map((c, i) => (
                                  <span
                                    key={i}
                                    title={c.name}
                                    className="h-3 w-3 rounded-full border border-zinc-300 shadow-xs"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Status (Featured) */}
                        <td className="px-6 py-4">
                          {product.featured ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <Sparkles className="h-3.5 w-3.5" /> Nổi bật
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                              Thường
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View live button */}
                            <Link
                              href={`/product/${product.id}`}
                              target="_blank"
                              className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                              title="Xem sản phẩm trên trang bán"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>

                            {/* Edit button */}
                            <button
                              onClick={() => handleOpenEditModal(product)}
                              className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                              title="Chỉnh sửa sản phẩm"
                            >
                              <Edit className="h-4 w-4" />
                            </button>

                            {/* Delete button */}
                            <button
                              onClick={() => setDeletingProduct(product)}
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                              title="Xoá sản phẩm"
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
          )}
        </div>
      </div>

      {/* Product Form Modal (Create / Edit) */}
      <ProductFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSuccess={handleFormSuccess}
        initialData={editingProduct}
        categories={categories}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleDeleteConfirm}
        product={deletingProduct}
        loading={isDeleting}
      />

      {/* Category Manager Modal */}
      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onCategoriesUpdated={() => fetchData(true)}
      />
    </div>
  );
}
