import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, MapPin, Package, ReceiptText, ShoppingBag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi | VIBECART",
  description: "Theo dõi các đơn hàng đã đặt bằng tài khoản VIBECART của bạn.",
  robots: { index: false, follow: false },
};

const priceFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const PAYMENT_LABEL: Record<string, string> = {
  cod: "Thanh toán khi nhận hàng (COD)",
  bank: "Chuyển khoản ngân hàng",
};

function formatDate(value: Date) {
  return value.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function MyOrdersPage() {
  const user = await requireUser("/account/orders");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { orderItems: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-zinc-50/50 pb-16 dark:bg-zinc-950">
      <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Tài khoản của tôi
          </Link>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100">
            <ReceiptText className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            Đơn hàng của tôi
            <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {orders.length} đơn
            </span>
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Chỉ hiển thị các đơn đặt khi đang đăng nhập bằng {user.email}.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <ShoppingBag className="mx-auto h-10 w-10 text-zinc-300 dark:text-zinc-600" />
            <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Bạn chưa có đơn hàng nào
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Đơn đặt ở trạng thái khách (chưa đăng nhập) sẽ không hiện ở đây.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-violet-500 hover:to-indigo-500"
            >
              <ShoppingBag className="h-4 w-4" />
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-col gap-2 border-b border-zinc-100 bg-zinc-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-800/40">
                  <div>
                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Đơn #{order.id.slice(-8).toUpperCase()}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      Đặt lúc {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      Đã tiếp nhận
                    </span>
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {priceFormatter.format(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {order.orderItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                          <Package className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {item.productName}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {[
                              item.selectedSize && `Size ${item.selectedSize}`,
                              item.selectedColor && `Màu ${item.selectedColor}`,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                            {" · "}SL: {item.quantity}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        {priceFormatter.format(item.productPrice * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-2 border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:text-zinc-400">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {order.customerName} · {order.customerPhone} ·{" "}
                    {order.customerAddress}
                  </p>
                  <p className="shrink-0">
                    {PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
