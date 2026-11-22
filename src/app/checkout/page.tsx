"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle, CreditCard, ShieldCheck, Truck, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { calcOrderTotals, formatVnd } from "@/lib/pricing";

/** Không cần subscribe gì cả — chỉ dùng để biết component đã hydrate ở client chưa. */
const subscribeToNothing = () => () => {};

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart } = useCart();
  const router = useRouter();

  // Form states
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    notes: "",
    paymentMethod: "cod",
  });

  // Flow states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderId, setOrderId] = useState("");
  /** Tổng tiền do server tính lại từ giá trong DB, dùng cho màn hình thành công. */
  const [serverTotal, setServerTotal] = useState<number | null>(null);

  /**
   * false khi SSR/hydrate, true sau khi đã ở client.
   * Dùng useSyncExternalStore thay vì setState trong useEffect để tránh
   * cascading render (và tránh lỗi react-hooks/set-state-in-effect).
   */
  const mounted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );

  // Sync back if cart is empty and not checked out
  useEffect(() => {
    if (mounted && cart.length === 0 && !isSuccess) {
      router.push("/cart");
    }
  }, [cart, isSuccess, router, mounted]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 w-full flex-grow flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: formData.fullName,
          customerEmail: formData.email,
          customerPhone: formData.phone,
          customerAddress: `${formData.address}, ${formData.city}`,
          paymentMethod: formData.paymentMethod,
          // Server sẽ tính lại tổng tiền từ giá trong DB; gửi lên chỉ để phát hiện lệch giá.
          totalAmount,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            selectedSize: item.selectedSize || undefined,
            selectedColor: item.selectedColor || undefined,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setIsSuccess(true);
        setOrderId(data.orderId);
        setServerTotal(
          typeof data?.totals?.totalAmount === "number" ? data.totals.totalAmount : null
        );
        clearCart();
      } else {
        const errorData = await response.json();
        if (
          errorData?.code === "PRICE_CHANGED" &&
          typeof errorData?.totals?.totalAmount === "number"
        ) {
          alert(
            `Giá đơn hàng vừa thay đổi. Tổng tiền mới là ${formatVnd(
              errorData.totals.totalAmount
            )}. Vui lòng kiểm tra lại giỏ hàng rồi đặt lại.`
          );
        } else {
          alert(errorData.error || "Có lỗi xảy ra khi xử lý đơn hàng. Vui lòng thử lại!");
        }
      }
    } catch (error) {
      console.error("Order submit failed:", error);
      alert("Kết nối đến máy chủ thất bại. Vui lòng thử lại sau!");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Dùng chung quy tắc với API để con số hiển thị và con số server tính không lệch nhau.
  const { shippingFee, totalAmount } = calcOrderTotals(cartTotal);

  if (isSuccess) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8 w-full flex-grow flex flex-col items-center justify-center text-center">
        <div className="rounded-full bg-green-50 p-6 dark:bg-zinc-900/50 text-green-600 dark:text-green-400 animate-pulse">
          <CheckCircle className="h-16 w-16" />
        </div>
        <h2 className="mt-6 text-3xl font-black text-zinc-900 dark:text-white flex items-center gap-2">
          Đặt hàng thành công!
          <Sparkles className="h-6 w-6 text-amber-500 fill-amber-500" />
        </h2>
        <p className="mt-2 text-sm text-zinc-500">
          Cảm ơn bạn <strong className="text-zinc-800 dark:text-zinc-200">{formData.fullName}</strong> đã tin tưởng và mua sắm tại VibeCart.
        </p>

        {/* Order Details Card */}
        <div className="mt-8 w-full rounded-2xl border border-zinc-200 bg-white p-6 text-left dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            Thông tin đơn hàng
          </h3>
          <div className="grid grid-cols-2 gap-y-3 text-sm">
            <span className="text-zinc-500">Mã đơn hàng:</span>
            <span className="font-bold text-zinc-900 dark:text-white text-right">{orderId}</span>

            <span className="text-zinc-500">Số điện thoại:</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200 text-right">{formData.phone}</span>

            <span className="text-zinc-500">Địa chỉ nhận hàng:</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200 text-right leading-snug">
              {formData.address}, {formData.city}
            </span>

            <span className="text-zinc-500">Phương thức:</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200 text-right">
              {formData.paymentMethod === "cod" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản ngân hàng"}
            </span>

            <span className="text-zinc-500 pt-2 border-t border-zinc-100 dark:border-zinc-800">Tổng thanh toán:</span>
            <span className="font-black text-indigo-600 dark:text-indigo-400 text-right text-lg pt-2 border-t border-zinc-100 dark:border-zinc-800">
              {formatVnd(serverTotal ?? totalAmount)}
            </span>
          </div>
        </div>

        <Link
          href="/"
          className="mt-8 w-full rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 transition-all dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 w-full flex-grow flex flex-col">
      <div className="flex items-center gap-2 mb-8">
        <Link
          href="/cart"
          className="flex items-center gap-1 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại giỏ hàng
        </Link>
      </div>

      <h1 className="text-3xl font-black text-zinc-900 tracking-tight dark:text-white mb-8">
        Thanh toán
      </h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left Columns (3/5): Shipping Form */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          {/* Shipping Address Container */}
          <div className="bg-white border border-zinc-200/60 rounded-2xl p-6 shadow-xs dark:bg-zinc-900 dark:border-zinc-800">
            <h2 className="text-lg font-bold text-zinc-800 dark:text-white mb-6 flex items-center gap-2">
              <Truck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Thông tin giao hàng
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Số điện thoại *
                </label>
                <input
                  type="tel"
                  required
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Ví dụ: 0987654321"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Địa chỉ Email (Nhận hóa đơn)
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Ví dụ: name@domain.com"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Địa chỉ nhận hàng *
                </label>
                <input
                  type="text"
                  required
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Số nhà, tên đường, phường/xã..."
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Tỉnh / Thành phố *
                </label>
                <select
                  required
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="">Chọn Tỉnh / Thành phố</option>
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                  <option value="Hải Phòng">Hải Phòng</option>
                  <option value="Bình Dương">Bình Dương</option>
                  <option value="Đồng Nai">Đồng Nai</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Ghi chú đơn hàng (Tùy chọn)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Ghi chú thêm về thời gian giao hàng, hướng dẫn chỉ đường..."
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white resize-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method Container */}
          <div className="bg-white border border-zinc-200/60 rounded-2xl p-6 shadow-xs dark:bg-zinc-900 dark:border-zinc-800">
            <h2 className="text-lg font-bold text-zinc-800 dark:text-white mb-6 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Phương thức thanh toán
            </h2>

            <div className="flex flex-col gap-3">
              <label className={`flex items-center gap-3 rounded-xl border p-4 cursor-pointer transition-all ${
                formData.paymentMethod === "cod"
                  ? "border-indigo-600 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-950/20"
                  : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
              }`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={formData.paymentMethod === "cod"}
                  onChange={handleChange}
                  className="h-4 w-4 text-indigo-600 border-zinc-300 focus:ring-indigo-500"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
                    Thanh toán khi nhận hàng (COD)
                  </span>
                  <span className="text-xs text-zinc-400">
                    Bạn sẽ trả tiền mặt khi nhân viên giao hàng đưa sản phẩm tới.
                  </span>
                </div>
              </label>

              <label className={`flex items-center gap-3 rounded-xl border p-4 cursor-pointer transition-all ${
                formData.paymentMethod === "bank"
                  ? "border-indigo-600 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-950/20"
                  : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
              }`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank"
                  checked={formData.paymentMethod === "bank"}
                  onChange={handleChange}
                  className="h-4 w-4 text-indigo-600 border-zinc-300 focus:ring-indigo-500"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
                    Chuyển khoản ngân hàng (Mock QR)
                  </span>
                  <span className="text-xs text-zinc-400">
                    Chuyển khoản nhanh qua tài khoản ngân hàng sau khi đặt hàng thành công.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Columns (2/5): Summary & Submit */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-white border border-zinc-200/60 rounded-2xl p-5 shadow-xs dark:bg-zinc-900 dark:border-zinc-800 flex flex-col gap-4 sticky top-24">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
              Đơn hàng của bạn ({cart.length})
            </h3>

            {/* List of checkout items */}
            <div className="max-h-60 overflow-y-auto flex flex-col gap-3 pr-1 divide-y divide-zinc-100 dark:divide-zinc-800">
              {cart.map((item, idx) => (
                <div key={idx} className={`flex items-center gap-3 justify-between ${idx > 0 ? "pt-3" : ""}`}>
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 rounded bg-zinc-50 overflow-hidden flex-shrink-0 border border-zinc-100 dark:border-zinc-800">
                      <Image
                        src={item.product.images[0]}
                        alt={item.product.name}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div className="flex flex-col text-xs leading-tight">
                      <span className="font-bold text-zinc-800 dark:text-zinc-200 line-clamp-1">
                        {item.product.name}
                      </span>
                      <span className="text-zinc-400">
                        SL: {item.quantity} {item.selectedSize && `• Size: ${item.selectedSize}`}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {formatVnd(item.product.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Summary details */}
            <div className="flex flex-col gap-2.5 text-sm pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex justify-between">
                <span className="text-zinc-500">Tạm tính</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">{formatVnd(cartTotal)}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-zinc-500">Phí vận chuyển</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  {shippingFee === 0 ? (
                    <span className="text-green-600 dark:text-green-400 font-bold">Miễn phí</span>
                  ) : (
                    formatVnd(shippingFee)
                  )}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-baseline pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-base font-bold text-zinc-900 dark:text-white">Tổng cộng</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {formatVnd(totalAmount)}
              </span>
            </div>

            {/* Security Notice */}
            <div className="mt-2 flex items-start gap-2 bg-indigo-50/50 dark:bg-indigo-950/20 p-3 rounded-lg border border-indigo-100/50 dark:border-indigo-900/50">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
              <p className="text-[10px] text-indigo-700 dark:text-indigo-300 leading-normal">
                Giao dịch của bạn được bảo mật an toàn. Dữ liệu thanh toán được mã hóa và không bao giờ lưu trữ trên máy chủ của chúng tôi.
              </p>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white font-semibold py-3 hover:bg-indigo-700 transition-colors shadow-md disabled:bg-zinc-400 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-600 text-sm mt-2"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Đang xử lý đơn hàng...
                </>
              ) : (
                <>
                  Xác nhận đặt hàng
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
