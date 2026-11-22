import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  MAX_ITEM_QUANTITY,
  MAX_ORDER_ITEMS,
  calcOrderTotals,
} from "@/lib/pricing";

/** Dữ liệu client được phép gửi lên — chỉ còn id, số lượng và biến thể. */
interface OrderItemInput {
  productId: string;
  quantity: number;
  selectedSize?: string | null;
  selectedColor?: string | null;
}

/** Một dòng hàng đã được xác thực và gắn giá/ tên lấy từ DB. */
interface ValidatedOrderItem {
  productId: string;
  productName: string;
  productPrice: number;
  quantity: number;
  selectedSize: string | null;
  selectedColor: string | null;
  lineTotal: number;
}

function badRequest(error: string, code: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, code, ...extra }, { status: 400 });
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOptionalString(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === "string";
}

/**
 * Xác thực danh sách item client gửi lên (chưa đụng tới DB).
 * Trả về danh sách đã chuẩn hoá hoặc thông điệp lỗi.
 */
function parseItems(
  rawItems: unknown
): { ok: true; items: OrderItemInput[] } | { ok: false; message: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, message: "Đơn hàng phải có ít nhất một sản phẩm." };
  }
  if (rawItems.length > MAX_ORDER_ITEMS) {
    return {
      ok: false,
      message: `Một đơn hàng tối đa ${MAX_ORDER_ITEMS} dòng sản phẩm.`,
    };
  }

  const items: OrderItemInput[] = [];
  for (const raw of rawItems) {
    if (typeof raw !== "object" || raw === null) {
      return { ok: false, message: "Dữ liệu sản phẩm không hợp lệ." };
    }
    const item = raw as Record<string, unknown>;

    if (!isNonEmptyString(item.productId)) {
      return { ok: false, message: "Thiếu mã sản phẩm (productId)." };
    }
    if (
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_ITEM_QUANTITY
    ) {
      return {
        ok: false,
        message: `Số lượng sản phẩm phải là số nguyên từ 1 đến ${MAX_ITEM_QUANTITY}.`,
      };
    }
    if (
      !isOptionalString(item.selectedSize) ||
      !isOptionalString(item.selectedColor)
    ) {
      return { ok: false, message: "Biến thể sản phẩm không hợp lệ." };
    }

    items.push({
      productId: item.productId,
      quantity: item.quantity,
      selectedSize: item.selectedSize ?? null,
      selectedColor: item.selectedColor ?? null,
    });
  }

  return { ok: true, items };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      paymentMethod,
      totalAmount,
      items: rawItems,
    } = body ?? {};

    // Simple validation
    if (
      !isNonEmptyString(customerName) ||
      !isNonEmptyString(customerPhone) ||
      !isNonEmptyString(customerAddress)
    ) {
      return badRequest(
        "Thiếu thông tin giao hàng bắt buộc.",
        "MISSING_CUSTOMER_INFO"
      );
    }

    const parsed = parseItems(rawItems);
    if (!parsed.ok) {
      return badRequest(parsed.message, "INVALID_ITEMS");
    }

    // Giá và tên sản phẩm luôn lấy từ DB — không tin dữ liệu client gửi lên.
    const productIds = [...new Set(parsed.items.map((item) => item.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, price: true },
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    const missingProductIds = productIds.filter((id) => !productById.has(id));
    if (missingProductIds.length > 0) {
      return badRequest(
        "Một số sản phẩm không còn tồn tại. Vui lòng làm mới giỏ hàng.",
        "PRODUCT_NOT_FOUND",
        { missingProductIds }
      );
    }

    const orderItems: ValidatedOrderItem[] = parsed.items.map((item) => {
      // Đã kiểm tra ở trên nên luôn tồn tại.
      const product = productById.get(item.productId)!;
      const productPrice = Math.round(product.price);
      return {
        productId: product.id,
        productName: product.name,
        productPrice,
        quantity: item.quantity,
        selectedSize: item.selectedSize ?? null,
        selectedColor: item.selectedColor ?? null,
        lineTotal: productPrice * item.quantity,
      };
    });

    const itemsTotal = orderItems.reduce(
      (sum, item) => sum + item.lineTotal,
      0
    );
    const totals = calcOrderTotals(itemsTotal);

    // Nếu client có gửi tổng tiền, phải khớp với tổng server tính.
    // Lệch nghĩa là giá đã thay đổi (hoặc client bị sửa) → không tạo đơn.
    if (totalAmount !== undefined && totalAmount !== null) {
      if (typeof totalAmount !== "number" || !Number.isFinite(totalAmount)) {
        return badRequest("Tổng tiền không hợp lệ.", "INVALID_TOTAL_AMOUNT");
      }
      if (Math.round(totalAmount) !== totals.totalAmount) {
        return NextResponse.json(
          {
            error:
              "Giá đơn hàng vừa thay đổi. Vui lòng kiểm tra lại giỏ hàng rồi đặt lại.",
            code: "PRICE_CHANGED",
            totals,
          },
          { status: 409 }
        );
      }
    }

    // Đơn của người đã đăng nhập sẽ thuộc về tài khoản đó.
    // userId luôn lấy từ session ở server, không tin dữ liệu client gửi lên.
    const currentUser = await getCurrentUser();

    // Create Order with associated OrderItems in a nested relation
    const order = await prisma.order.create({
      data: {
        customerName: customerName.trim(),
        customerEmail: isNonEmptyString(customerEmail) ? customerEmail : "",
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        paymentMethod: isNonEmptyString(paymentMethod) ? paymentMethod : "cod",
        totalAmount: totals.totalAmount,
        userId: currentUser?.id ?? null,
        orderItems: {
          create: orderItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            productPrice: item.productPrice,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
          })),
        },
      },
      include: {
        orderItems: true,
      },
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      order,
      totals,
    });
  } catch (error) {
    console.error("Failed to create order:", error);
    return NextResponse.json(
      { error: "Failed to process order checkout" },
      { status: 500 }
    );
  }
}
