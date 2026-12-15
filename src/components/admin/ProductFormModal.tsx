"use client";

import React, { useState } from "react";
import { X, Plus, Trash2, Image as ImageIcon, Sparkles, AlertCircle, Check, Loader2 } from "lucide-react";
import { Product, ProductColor } from "@/data/products";

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (product: Product, isEdit: boolean) => void;
  initialData?: Product | null;
  categories: { id: string; name: string }[];
}

/** Giá trị mặc định khi tạo sản phẩm mới. */
const NEW_PRODUCT_DEFAULTS = {
  images: ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80"],
  sizes: ["S", "M", "L"],
  colors: [
    { name: "Đen", hex: "#18181b" },
    { name: "Trắng", hex: "#f4f4f5" },
  ] as ProductColor[],
  details: ["Chất liệu cao cấp, độ bền vượt trội", "Thiết kế hiện đại, phù hợp nhiều phong cách"],
};

/**
 * Chỉ mount form khi modal mở. Mỗi lần mở (hoặc đổi sản phẩm đang sửa) form được
 * mount lại nên state tự khởi tạo từ `initialData`, không cần effect để reset.
 */
export default function ProductFormModal(props: ProductFormModalProps) {
  if (!props.isOpen) return null;
  return <ProductForm key={props.initialData?.id ?? "new"} {...props} />;
}

function ProductForm({
  onClose,
  onSuccess,
  initialData,
  categories,
}: ProductFormModalProps) {
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name || "");
  const [categoryId, setCategoryId] = useState(
    () => initialData?.category || categories.find((c) => c.id !== "all")?.id || "clothing",
  );
  const [price, setPrice] = useState<number | "">(initialData?.price ?? "");
  const [originalPrice, setOriginalPrice] = useState<number | "">(initialData?.originalPrice ?? "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [featured, setFeatured] = useState(Boolean(initialData?.featured));

  // Images
  const [images, setImages] = useState<string[]>(() =>
    initialData
      ? initialData.images?.length > 0 ? [...initialData.images] : [""]
      : [...NEW_PRODUCT_DEFAULTS.images],
  );

  // Sizes
  const [sizes, setSizes] = useState<string[]>(() =>
    initialData ? [...(initialData.sizes ?? [])] : [...NEW_PRODUCT_DEFAULTS.sizes],
  );
  const [newSizeInput, setNewSizeInput] = useState("");

  // Colors
  const [colors, setColors] = useState<ProductColor[]>(() =>
    initialData ? [...(initialData.colors ?? [])] : [...NEW_PRODUCT_DEFAULTS.colors],
  );
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#000000");

  // Details / Highlights
  const [details, setDetails] = useState<string[]>(() =>
    initialData ? [...(initialData.details ?? [])] : [...NEW_PRODUCT_DEFAULTS.details],
  );
  const [newDetailInput, setNewDetailInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline quick category creation
  const [isAddingCat, setIsAddingCat] = useState(false);
  const [newCatInlineName, setNewCatInlineName] = useState("");
  const [catInlineLoading, setCatInlineLoading] = useState(false);
  const [createdCategories, setCreatedCategories] = useState<{ id: string; name: string }[]>([]);
  const localCategories = [
    ...categories,
    ...createdCategories.filter((created) => !categories.some((c) => c.id === created.id)),
  ];

  const handleQuickCreateCategory = async () => {
    if (!newCatInlineName.trim()) return;
    setCatInlineLoading(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatInlineName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi tạo danh mục");
      
      setCreatedCategories((prev) => [...prev, { id: data.id, name: data.name }]);
      setCategoryId(data.id);
      setIsAddingCat(false);
      setNewCatInlineName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo danh mục");
    } finally {
      setCatInlineLoading(false);
    }
  };

  // Handlers for images
  const handleAddImageField = () => setImages([...images, ""]);
  const handleRemoveImage = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    setImages(updated.length > 0 ? updated : [""]);
  };
  const handleImageChange = (index: number, value: string) => {
    const updated = [...images];
    updated[index] = value;
    setImages(updated);
  };

  // Handlers for sizes
  const handleAddSize = () => {
    if (newSizeInput.trim() && !sizes.includes(newSizeInput.trim())) {
      setSizes([...sizes, newSizeInput.trim()]);
      setNewSizeInput("");
    }
  };
  const handleRemoveSize = (sizeToRemove: string) => {
    setSizes(sizes.filter((s) => s !== sizeToRemove));
  };

  // Handlers for colors
  const handleAddColor = () => {
    if (newColorName.trim()) {
      setColors([...colors, { name: newColorName.trim(), hex: newColorHex }]);
      setNewColorName("");
    }
  };
  const handleRemoveColor = (index: number) => {
    setColors(colors.filter((_, i) => i !== index));
  };

  // Handlers for details
  const handleAddDetail = () => {
    if (newDetailInput.trim()) {
      setDetails([...details, newDetailInput.trim()]);
      setNewDetailInput("");
    }
  };
  const handleRemoveDetail = (index: number) => {
    setDetails(details.filter((_, i) => i !== index));
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Vui lòng nhập tên sản phẩm.");
      return;
    }
    if (price === "" || Number(price) < 0) {
      setError("Vui lòng nhập giá hợp lệ.");
      return;
    }

    const cleanImages = images.map((img) => img.trim()).filter((img) => img.length > 0);
    if (cleanImages.length === 0) {
      setError("Vui lòng cung cấp ít nhất 1 đường dẫn hình ảnh.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: name.trim(),
        category: categoryId,
        price: Number(price),
        originalPrice: originalPrice !== "" ? Number(originalPrice) : undefined,
        description: description.trim(),
        featured,
        images: cleanImages,
        sizes: sizes.length > 0 ? sizes : undefined,
        colors: colors.length > 0 ? colors : undefined,
        details: details.length > 0 ? details : undefined,
      };

      const url = isEdit ? `/api/products/${initialData?.id}` : `/api/products`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Có lỗi xảy ra khi lưu sản phẩm");
      }

      onSuccess(data, isEdit);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi hệ thống khi gửi dữ liệu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm transition-all animate-in fade-in">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900 dark:border dark:border-zinc-800">
        {/* Header */}
        <div className="sticky top-0 z-10 -mx-6 -mt-6 mb-6 flex items-center justify-between border-b border-zinc-100 bg-white/95 px-6 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {isEdit ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
              </h2>
              <p className="text-xs text-zinc-500">
                {isEdit ? `ID: ${initialData?.id}` : "Nhập đầy đủ thông tin để đăng bán sản phẩm"}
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

        {/* Error notice */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Thông tin cơ bản */}
          <div className="space-y-4 rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Thông tin cơ bản
            </h3>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Tên sản phẩm <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Áo Khoác Bomber Minimalist"
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Danh mục <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingCat(!isAddingCat)}
                    className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    {isAddingCat ? "Chọn có sẵn" : "+ Tạo mới"}
                  </button>
                </div>

                {isAddingCat ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCatInlineName}
                      onChange={(e) => setNewCatInlineName(e.target.value)}
                      placeholder="Tên danh mục mới..."
                      className="w-full rounded-xl border border-indigo-300 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none focus:border-indigo-600 dark:border-indigo-700 dark:bg-zinc-800 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={handleQuickCreateCategory}
                      disabled={catInlineLoading || !newCatInlineName.trim()}
                      className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500"
                    >
                      {catInlineLoading ? "..." : "Tạo"}
                    </button>
                  </div>
                ) : (
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    {localCategories
                      .filter((c) => c.id !== "all")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Giá bán (VNĐ) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="650000"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Giá gốc (VNĐ) <span className="text-zinc-400 font-normal">(tuỳ chọn)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="850000"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <label className="relative flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-800"
                />
                <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Đánh dấu là Sản phẩm nổi bật (Featured)
                </span>
              </label>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Mô tả sản phẩm
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả tóm tắt phong cách, chất liệu, tính năng của sản phẩm..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* Section 2: Hình ảnh sản phẩm */}
          <div className="space-y-4 rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Hình ảnh sản phẩm (URLs) <span className="text-red-500">*</span>
                </h3>
                <p className="text-xs text-zinc-500">Cung cấp link ảnh trực tuyến (Unsplash, Imgur, Cloudinary,...)</p>
              </div>
              <button
                type="button"
                onClick={handleAddImageField}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm link ảnh
              </button>
            </div>

            <div className="space-y-3">
              {images.map((imgUrl, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800">
                    {imgUrl.trim() ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={imgUrl}
                        alt="Preview"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-zinc-400">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <input
                    type="url"
                    value={imgUrl}
                    onChange={(e) => handleImageChange(index, e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                  {images.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(index)}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Kích thước & Màu sắc */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Sizes */}
            <div className="space-y-3 rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Kích thước (Sizes)
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSizeInput}
                  onChange={(e) => setNewSizeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSize();
                    }
                  }}
                  placeholder="Nhập size (S, M, 39, 40,...)"
                  className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={handleAddSize}
                  className="rounded-xl bg-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600"
                >
                  Thêm
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {sizes.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 shadow-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => handleRemoveSize(s)}
                      className="text-zinc-400 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {sizes.length === 0 && (
                  <span className="text-xs text-zinc-400">Chưa có kích cỡ nào</span>
                )}
              </div>
            </div>

            {/* Colors */}
            <div className="space-y-3 rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Màu sắc (Colors)
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newColorHex}
                  onChange={(e) => setNewColorHex(e.target.value)}
                  className="h-8 w-8 cursor-pointer rounded-lg border-0 p-0"
                />
                <input
                  type="text"
                  value={newColorName}
                  onChange={(e) => setNewColorName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddColor();
                    }
                  }}
                  placeholder="Tên màu (Đen, Xanh, Trắng...)"
                  className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={handleAddColor}
                  className="rounded-xl bg-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600"
                >
                  Thêm
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {colors.map((c, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 shadow-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-zinc-300 shadow-xs"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveColor(index)}
                      className="text-zinc-400 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {colors.length === 0 && (
                  <span className="text-xs text-zinc-400">Chưa có màu sắc nào</span>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Đặc điểm chi tiết */}
          <div className="space-y-3 rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Đặc điểm nổi bật (Chi tiết kỹ thuật)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newDetailInput}
                onChange={(e) => setNewDetailInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddDetail();
                  }
                }}
                placeholder="Nhập đặc điểm (Ví dụ: Chất liệu 100% Cotton, Chống nước nhẹ,...)"
                className="flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <button
                type="button"
                onClick={handleAddDetail}
                className="rounded-xl bg-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600"
              >
                Thêm
              </button>
            </div>

            <div className="space-y-2">
              {details.map((d, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    {d}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDetail(index)}
                    className="text-zinc-400 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="sticky bottom-0 -mx-6 -mb-6 flex items-center justify-end gap-3 border-t border-zinc-100 bg-white/95 px-6 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>{isEdit ? "Cập nhật sản phẩm" : "Đăng bán sản phẩm"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
