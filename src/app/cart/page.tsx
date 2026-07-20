"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag, Percent } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, cartTotal } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  // Coupon state
  const [couponCode, setCouponCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");
    
    if (couponCode.toUpperCase() === "WELCOME10") {
      setDiscountPercent(10);
      setCouponSuccess("Áp dụng mã WELCOME10 thành công! Giảm 10% tổng hóa đơn.");
    } else if (couponCode.toUpperCase() === "FREESHIP") {
      setDiscountPercent(5);
      setCouponSuccess("Áp dụng mã FREESHIP thành công! Giảm 5% tổng hóa đơn.");
    } else {
      setCouponError("Mã giảm giá không hợp lệ. Hãy thử WELCOME10.");
    }
  };

  // Calculations
  const shippingFee = cartTotal > 1000000 || cartTotal === 0 ? 0 : 30000;
  const discountAmount = (cartTotal * discountPercent) / 100;
  const totalAmount = cartTotal + shippingFee - discountAmount;

  if (!mounted) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full flex-grow flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full flex-grow flex flex-col items-center justify-center text-center">
        <div className="rounded-full bg-indigo-50 p-6 dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400">
          <ShoppingBag className="h-12 w-12" />
        </div>
        <h2 className="mt-6 text-2xl font-black text-zinc-900 dark:text-white">Giỏ hàng của bạn đang trống</h2>
        <p className="mt-2 text-sm text-zinc-500 max-w-md">
          Chưa có sản phẩm nào được thêm vào giỏ hàng. Hãy quay lại cửa hàng để chọn cho mình những món đồ ưng ý nhất!
        </p>
        <Link
          href="/"
          className="mt-8 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 transition-all dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 w-full flex-grow flex flex-col">
      <h1 className="text-3xl font-black text-zinc-900 tracking-tight dark:text-white mb-8">
        Giỏ hàng của bạn
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Cart Items List */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {cart.map((item, index) => (
            <div
              key={`${item.product.id}-${item.selectedSize || ""}-${item.selectedColor || ""}-${index}`}
              className="flex items-center gap-4 bg-white border border-zinc-200/60 rounded-2xl p-4 shadow-xs dark:bg-zinc-900 dark:border-zinc-800"
            >
              {/* Product Image */}
              <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-lg overflow-hidden flex-shrink-0 bg-zinc-50 border border-zinc-100 dark:border-zinc-800">
                <Image
                  src={item.product.images[0]}
                  alt={item.product.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 80px, 96px"
                />
              </div>

              {/* Product Info & Actions */}
              <div className="flex-grow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <Link
                    href={`/product/${item.product.id}`}
                    className="font-bold text-zinc-800 hover:text-indigo-600 dark:text-zinc-100 dark:hover:text-indigo-400 text-sm sm:text-base line-clamp-1"
                  >
                    {item.product.name}
                  </Link>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-400 font-medium">
                    {item.selectedColor && (
                      <span className="flex items-center gap-1">
                        Màu: <span className="text-zinc-700 dark:text-zinc-200 font-bold">{item.selectedColor}</span>
                      </span>
                    )}
                    {item.selectedSize && (
                      <span className="flex items-center gap-1">
                        Kích cỡ: <span className="text-zinc-700 dark:text-zinc-200 font-bold">{item.selectedSize}</span>
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-black text-zinc-900 dark:text-white mt-1">
                    {formatPrice(item.product.price)}
                  </span>
                </div>

                {/* Controls (Quantity + Delete) */}
                <div className="flex items-center justify-between sm:justify-end gap-6">
                  {/* Quantity Pick */}
                  <div className="flex items-center border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden h-9">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.selectedSize, item.selectedColor)}
                      className="px-2.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="px-2 font-bold text-xs w-8 text-center text-zinc-800 dark:text-zinc-200">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.selectedSize, item.selectedColor)}
                      className="px-2.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Subtotal & Delete */}
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 hidden sm:inline min-w-[90px] text-right">
                      {formatPrice(item.product.price * item.quantity)}
                    </span>
                    <button
                      onClick={() => removeFromCart(item.product.id, item.selectedSize, item.selectedColor)}
                      className="rounded-full p-2 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Order Summary & Coupon */}
        <div className="flex flex-col gap-6">
          {/* Coupon Promo Block */}
          <div className="bg-white border border-zinc-200/60 rounded-2xl p-5 shadow-xs dark:bg-zinc-900 dark:border-zinc-800">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-1.5">
              <Tag className="h-4 w-4 text-indigo-500" />
              Mã giảm giá
            </h3>
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Nhập mã (ví dụ: WELCOME10)..."
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
              >
                Áp dụng
              </button>
            </form>
            {couponError && (
              <p className="mt-2 text-xs text-rose-500 font-medium">{couponError}</p>
            )}
            {couponSuccess && (
              <p className="mt-2 text-xs text-green-600 dark:text-green-400 font-medium">{couponSuccess}</p>
            )}
            <div className="mt-3 text-[11px] text-zinc-400 font-medium bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-lg flex items-center gap-2">
              <Percent className="h-3.5 w-3.5 text-indigo-500" />
              <span>Gợi ý: Nhập <strong>WELCOME10</strong> để giảm giá 10% cho tất cả các đơn hàng!</span>
            </div>
          </div>

          {/* Pricing breakdown summary */}
          <div className="bg-white border border-zinc-200/60 rounded-2xl p-5 shadow-xs dark:bg-zinc-900 dark:border-zinc-800 flex flex-col gap-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
              Tóm tắt đơn hàng
            </h3>
            
            <div className="flex flex-col gap-2.5 text-sm pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex justify-between">
                <span className="text-zinc-500">Tạm tính</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">{formatPrice(cartTotal)}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-zinc-500">Phí vận chuyển</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  {shippingFee === 0 ? (
                    <span className="text-green-600 dark:text-green-400 font-bold">Miễn phí</span>
                  ) : (
                    formatPrice(shippingFee)
                  )}
                </span>
              </div>

              {discountPercent > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>Giảm giá ({discountPercent}%)</span>
                  <span className="font-bold">- {formatPrice(discountAmount)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-baseline pt-2">
              <span className="text-base font-bold text-zinc-900 dark:text-white">Tổng cộng</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {formatPrice(totalAmount)}
              </span>
            </div>

            {/* Note about free shipping */}
            {cartTotal < 1000000 && (
              <p className="text-[11px] text-zinc-400 text-center">
                Mua thêm <strong className="text-zinc-600 dark:text-zinc-300">{formatPrice(1000000 - cartTotal)}</strong> để được miễn phí vận chuyển!
              </p>
            )}

            {/* Checkout Action buttons */}
            <div className="flex flex-col gap-2 mt-2">
              <Link
                href="/checkout"
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white font-semibold py-3 hover:bg-indigo-700 transition-colors shadow-md dark:bg-indigo-500 dark:hover:bg-indigo-600 text-sm"
              >
                Tiến hành thanh toán
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/"
                className="flex items-center justify-center rounded-xl border border-zinc-200 bg-white py-3 text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
