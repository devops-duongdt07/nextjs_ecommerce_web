"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Star, Heart, ShoppingBag, Plus, Minus, ArrowLeft, Check, Sparkles } from "lucide-react";
import { Product, CATEGORIES } from "@/data/products";
import { useCart } from "@/context/CartContext";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();

  const id = params?.id as string;

  // States
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notification, setNotification] = useState<string | null>(null);

  // Fetch product detail and related products
  useEffect(() => {
    if (!id) return;
    
    const fetchProductDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/products/${id}`);
        if (res.ok) {
          const data = await res.json();
          setProduct(data.product);
          setRelatedProducts(data.relatedProducts);
        } else {
          setProduct(null);
        }
      } catch (error) {
        console.error("Error fetching product details:", error);
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProductDetails();
  }, [id]);

  // Set default color and size when product changes
  useEffect(() => {
    if (product) {
      if (product.colors && product.colors.length > 0) {
        setSelectedColor(product.colors[0].name);
      } else {
        setSelectedColor("");
      }
      if (product.sizes && product.sizes.length > 0) {
        setSelectedSize(product.sizes[0]);
      } else {
        setSelectedSize("");
      }
      setActiveImageIndex(0);
      setQuantity(1);
    }
  }, [product]);

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center p-12">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-16 text-center px-4">
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">Không tìm thấy sản phẩm</h2>
        <p className="mt-2 text-zinc-500 max-w-sm">
          Sản phẩm này có thể không tồn tại hoặc đã bị xóa khỏi hệ thống.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại trang chủ
        </Link>
      </div>
    );
  }

  const handleDecreaseQuantity = () => {
    if (quantity > 1) setQuantity((prev) => prev - 1);
  };

  const handleIncreaseQuantity = () => {
    if (quantity < 10) setQuantity((prev) => prev + 1);
  };

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedSize || undefined, selectedColor || undefined);
    setNotification(`Đã thêm ${quantity} x "${product.name}" vào giỏ hàng!`);
    setTimeout(() => setNotification(null), 3000);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);
  };

  const activeColorHex = product.colors?.find(c => c.name === selectedColor)?.hex;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 w-full flex-grow flex flex-col">
      {/* Toast notification */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg animate-bounce dark:bg-white dark:text-zinc-900 font-medium">
          <ShoppingBag className="h-4 w-4 text-indigo-400 dark:text-indigo-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Back button and Breadcrumbs */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-500 mb-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 mr-2"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại
        </button>
        <span>/</span>
        <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-200">Trang chủ</Link>
        <span>/</span>
        <Link href={`/?category=${product.category}`} className="capitalize hover:text-zinc-900 dark:hover:text-zinc-200">
          {CATEGORIES.find((c) => c.id === product.category)?.name}
        </Link>
        <span>/</span>
        <span className="text-zinc-900 font-medium line-clamp-1 max-w-[200px] sm:max-w-none dark:text-zinc-100">
          {product.name}
        </span>
      </div>

      {/* Product Main Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 bg-white rounded-2xl p-6 sm:p-8 border border-zinc-200/60 shadow-xs dark:bg-zinc-900 dark:border-zinc-800">
        {/* Left Column: Image Gallery */}
        <div className="flex flex-col gap-4">
          <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200/50 dark:border-zinc-800">
            <Image
              src={product.images[activeImageIndex]}
              alt={product.name}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 550px"
            />
            {product.originalPrice && (
              <span className="absolute top-4 left-4 bg-rose-500 text-white text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-md">
                <Sparkles className="h-3 w-3" />
                Sale
              </span>
            )}
          </div>
          
          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto py-1">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 bg-zinc-50 flex-shrink-0 transition-all ${
                    idx === activeImageIndex
                      ? "border-indigo-600 scale-105"
                      : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Info */}
        <div className="flex flex-col gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-400 uppercase tracking-widest font-semibold mb-2">
              <span>{CATEGORIES.find((c) => c.id === product.category)?.name}</span>
              <span>•</span>
              <div className="flex items-center text-amber-500">
                <Star className="h-3.5 w-3.5 fill-current" />
                <span className="ml-1 text-zinc-700 font-bold dark:text-zinc-300">
                  {product.rating.rate}
                </span>
                <span className="ml-1 normal-case text-zinc-400 font-normal">
                  ({product.rating.count} đánh giá)
                </span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight dark:text-white leading-tight">
              {product.name}
            </h1>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-4 py-3 border-y border-zinc-100 dark:border-zinc-800">
            <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <>
                <span className="text-lg text-zinc-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
                <span className="text-xs font-bold text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-2.5 py-1 rounded-md">
                  Giảm {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                </span>
              </>
            )}
          </div>

          {/* Description */}
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {product.description}
          </p>

          {/* Colors Selection */}
          {product.colors && product.colors.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                Màu sắc: <span className="text-zinc-900 dark:text-white font-black">{selectedColor}</span>
              </span>
              <div className="flex gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    style={{ backgroundColor: color.hex }}
                    className={`h-8 w-8 rounded-full border-2 shadow-xs transition-all relative flex items-center justify-center ${
                      selectedColor === color.name
                        ? "border-indigo-600 scale-110 ring-2 ring-indigo-100 dark:ring-indigo-950"
                        : "border-zinc-200 dark:border-zinc-800 hover:scale-105"
                    }`}
                    title={color.name}
                  >
                    {selectedColor === color.name && (
                      <Check
                        className={`h-4 w-4 ${
                          color.hex === "#ffffff" || color.hex === "#e5e7eb" ? "text-zinc-900" : "text-white"
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes Selection */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Kích cỡ: <span className="text-zinc-900 dark:text-white font-black">{selectedSize}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-12 rounded-lg border px-3 py-2 text-xs font-bold transition-all ${
                      selectedSize === size
                        ? "border-indigo-600 bg-indigo-50 text-indigo-600 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-400"
                        : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity and Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            {/* Quantity Selector */}
            <div className="flex items-center border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden self-start h-12">
              <button
                onClick={handleDecreaseQuantity}
                className="p-3 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-4 font-bold text-sm w-12 text-center text-zinc-800 dark:text-zinc-200">
                {quantity}
              </span>
              <button
                onClick={handleIncreaseQuantity}
                className="p-3 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 flex-grow">
              <button
                onClick={handleAddToCart}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors shadow-md dark:bg-indigo-500 dark:hover:bg-indigo-600 h-12"
              >
                <ShoppingBag className="h-4 w-4" />
                Thêm vào giỏ hàng
              </button>
              <button
                onClick={() => toggleWishlist(product)}
                className="rounded-xl border border-zinc-200 p-3 text-zinc-500 hover:bg-zinc-50 hover:text-rose-500 transition-all dark:border-zinc-800 dark:hover:bg-zinc-800 h-12 w-12 flex items-center justify-center"
                aria-label="Toggle wishlist"
              >
                <Heart
                  className={`h-5 w-5 transition-all ${
                    isInWishlist(product.id) ? "fill-rose-500 text-rose-500 scale-110" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Details Bullet List */}
          {product.details && product.details.length > 0 && (
            <div className="flex flex-col gap-2 pt-6 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Chi tiết sản phẩm
              </span>
              <ul className="list-disc pl-5 text-xs text-zinc-500 dark:text-zinc-400 space-y-1.5 leading-relaxed">
                {product.details.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Related Products Grid */}
      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white border-b border-zinc-200 pb-4 dark:border-zinc-800">
            Sản phẩm tương tự
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.id}`}
                className="group relative flex flex-col rounded-xl border border-zinc-200/60 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 group-hover:opacity-90">
                  <Image
                    src={p.images[0]}
                    alt={p.name}
                    fill
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 250px"
                  />
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleWishlist(p);
                    }}
                    className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 shadow-sm backdrop-blur-xs transition-colors hover:bg-white text-zinc-500 hover:text-rose-500 dark:bg-zinc-800/90 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <Heart
                      className={`h-4 w-4 transition-all ${
                        isInWishlist(p.id) ? "fill-rose-500 text-rose-500" : ""
                      }`}
                    />
                  </button>
                </div>
                <div className="mt-4 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">
                      <span className="uppercase font-semibold tracking-wider">
                        {CATEGORIES.find((c) => c.id === p.category)?.name}
                      </span>
                      <span>•</span>
                      <div className="flex items-center text-amber-500">
                        <Star className="h-3 w-3 fill-current" />
                        <span className="ml-0.5 text-zinc-600 dark:text-zinc-400 font-medium">
                          {p.rating.rate}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-800 line-clamp-1 dark:text-zinc-100">
                      {p.name}
                    </h3>
                  </div>
                  <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <span className="text-sm font-black text-zinc-900 dark:text-white">
                      {formatPrice(p.price)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        // Add default size/color
                        const defaultCol = p.colors && p.colors.length > 0 ? p.colors[0].name : undefined;
                        const defaultSz = p.sizes && p.sizes.length > 0 ? p.sizes[0] : undefined;
                        addToCart(p, 1, defaultSz, defaultCol);
                        setNotification(`Đã thêm "${p.name}" vào giỏ hàng!`);
                        setTimeout(() => setNotification(null), 3000);
                      }}
                      className="rounded-full bg-indigo-50 p-2 text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-500 dark:hover:text-white"
                    >
                      <ShoppingBag className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
