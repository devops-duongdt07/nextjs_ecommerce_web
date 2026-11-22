/**
 * Quy tắc tính tiền dùng chung cho UI và API.
 *
 * Server luôn là nguồn sự thật: API đơn hàng import các hàm ở đây để tính lại
 * tổng tiền từ giá trong DB, không tin `totalAmount` do client gửi lên.
 */

/** Phí vận chuyển mặc định (VND). */
export const SHIPPING_FEE = 30_000;

/**
 * Ngưỡng miễn phí vận chuyển (VND).
 *
 * Dùng so sánh `>` (không phải `>=`) để khớp với hành vi UI hiện tại; nếu đổi
 * thành `>=` thì đơn đúng 1.000.000đ sẽ bị lệch giữa client và server.
 */
export const FREE_SHIPPING_THRESHOLD = 1_000_000;

/** Số lượng tối đa cho một dòng sản phẩm. */
export const MAX_ITEM_QUANTITY = 999;

/** Số dòng sản phẩm tối đa trong một đơn. */
export const MAX_ORDER_ITEMS = 100;

export interface OrderTotals {
  /** Tổng tiền hàng (chưa gồm phí vận chuyển). */
  itemsTotal: number;
  shippingFee: number;
  totalAmount: number;
}

/** Tính tổng đơn hàng từ tổng tiền hàng. Tiền VND được làm tròn về số nguyên. */
export function calcOrderTotals(itemsTotal: number): OrderTotals {
  const roundedItemsTotal = Math.round(itemsTotal);
  const shippingFee =
    roundedItemsTotal > FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  return {
    itemsTotal: roundedItemsTotal,
    shippingFee,
    totalAmount: roundedItemsTotal + shippingFee,
  };
}

/** Định dạng tiền VND, ví dụ `1.250.000 ₫`. */
export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
}
