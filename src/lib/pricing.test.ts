import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calcOrderTotals,
  formatVnd,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
} from "./pricing";

describe("calcOrderTotals", () => {
  it("cộng phí vận chuyển khi đơn dưới ngưỡng", () => {
    assert.deepEqual(calcOrderTotals(500_000), {
      itemsTotal: 500_000,
      shippingFee: SHIPPING_FEE,
      totalAmount: 500_000 + SHIPPING_FEE,
    });
  });

  it("vẫn tính phí khi đơn đúng bằng ngưỡng (so sánh >, không phải >=)", () => {
    const totals = calcOrderTotals(FREE_SHIPPING_THRESHOLD);
    assert.equal(totals.shippingFee, SHIPPING_FEE);
  });

  it("miễn phí vận chuyển khi đơn vượt ngưỡng", () => {
    const totals = calcOrderTotals(FREE_SHIPPING_THRESHOLD + 1);
    assert.equal(totals.shippingFee, 0);
    assert.equal(totals.totalAmount, FREE_SHIPPING_THRESHOLD + 1);
  });

  it("làm tròn tiền hàng về số nguyên", () => {
    assert.equal(calcOrderTotals(99_999.6).itemsTotal, 100_000);
  });
});

describe("formatVnd", () => {
  it("định dạng theo vi-VN với ký hiệu ₫", () => {
    const formatted = formatVnd(1_250_000);
    assert.match(formatted, /1\.250\.000/);
    assert.match(formatted, /₫/);
  });
});
