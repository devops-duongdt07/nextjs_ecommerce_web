"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, Heart, ShoppingCart, ArrowLeft, Eye, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { CATEGORIES } from "@/data/products";

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const [notification, setNotification] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleQuickAdd = (e: React.MouseEvent, product: any) => {
    e.preventDefault();
    e.stopPropagation();

    const defaultColor = product.colors && product.colors.length > 0 ? product.colors[0].name : undefined;
    const defaultSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : undefined;

    addToCart(product, 1, defaultSize, defaultColor);

    setNotification(`Đã thêm "${product.name}" vào giỏ hàng!`);
    setTimeout(() => setNotification(null), 3000);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full flex-grow flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full flex-grow flex flex-col items-center justify-center text-center">
        <div className="rounded-full bg-rose-50 p-6 dark:bg-zinc-900 text-rose-500 dark:text-rose-400">
          <Heart className="h-12 w-12" />
        </div>
        <h2 className="mt-6 text-2xl font-black text-zinc-900 dark:text-white">Danh sách yêu thích trống</h2>
        <p className="mt-2 text-sm text-zinc-500 max-w-md">
          Bạn chưa lưu sản phẩm nào vào mục yêu thích. Hãy nhấn nút hình trái tim tại các sản phẩm để lưu lại tại đây!
        </p>
        <Link
          href="/"
          className="mt-8 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 transition-all dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          Khám phá cửa hàng
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 w-full flex-grow flex flex-col">
      {/* Toast notification */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg animate-bounce dark:bg-white dark:text-zinc-900 font-medium">
          <ShoppingBag className="h-4 w-4 text-indigo-400 dark:text-indigo-600" />
          <span>{notification}</span>
        </div>
      )}

      <div className="flex items-center gap-2 mb-8">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại cửa hàng
        </Link>
      </div>

      <h1 className="text-3xl font-black text-zinc-900 tracking-tight dark:text-white mb-8 flex items-center gap-2">
        Sản phẩm yêu thích
        <Heart className="h-6 w-6 text-rose-500 fill-rose-500" />
      </h1>

      {/* Grid of wishlist items */}
      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {wishlist.map((product) => (
          <div
            key={product.id}
            className="group relative flex flex-col rounded-xl border border-zinc-200/60 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 group-hover:opacity-90">
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 250px"
              />
              
              {/* Quick view link */}
              <Link href={`/product/${product.id}`} className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <div className="rounded-full bg-white/95 p-2 shadow-md text-zinc-700 transform translate-y-2 group-hover:translate-y-0 transition-transform">
                  <Eye className="h-5 w-5" />
                </div>
              </Link>

              {/* Wishlist Button (Remove) */}
              <button
                onClick={() => toggleWishlist(product)}
                className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 shadow-sm backdrop-blur-xs transition-colors hover:bg-white text-rose-500 dark:bg-zinc-800/90 dark:hover:bg-zinc-800"
              >
                <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
              </button>
            </div>

            <div className="mt-4 flex flex-col flex-1 justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">
                  <span className="uppercase font-semibold tracking-wider">
                    {CATEGORIES.find((c) => c.id === product.category)?.name}
                  </span>
                  <span>•</span>
                  <div className="flex items-center text-amber-500">
                    <Star className="h-3 w-3 fill-current" />
                    <span className="ml-0.5 text-zinc-600 dark:text-zinc-400 font-medium">
                      {product.rating.rate}
                    </span>
                  </div>
                </div>
                <Link href={`/product/${product.id}`}>
                  <h3 className="text-sm font-bold text-zinc-800 line-clamp-1 hover:text-indigo-600 dark:text-zinc-100 dark:hover:text-indigo-400 transition-colors">
                    {product.name}
                  </h3>
                </Link>
                <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                  {product.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <span className="text-sm font-black text-zinc-900 dark:text-white">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="block text-xs text-zinc-400 line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>
                <button
                  onClick={(e) => handleQuickAdd(e, product)}
                  className="rounded-full bg-indigo-50 p-2 text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-500 dark:hover:text-white"
                  aria-label="Add to cart"
                >
                  <ShoppingCart className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
