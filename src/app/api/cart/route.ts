import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireUserApi } from "@/lib/auth";
import { toProductDTO } from "@/lib/product-mapper";

const MAX_CART_LINES = 100;
const MAX_QUANTITY = 99;

const productInclude = {
  images: true,
  sizes: true,
  colors: true,
  details: true,
} as const;

export async function GET() {
  const denied = await requireUserApi();
  if (denied) return denied;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });

  try {
    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { product: { include: productInclude } },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      items: items.map((item) => ({
        product: toProductDTO(item.product),
        quantity: item.quantity,
        selectedSize: item.selectedSize ?? undefined,
        selectedColor: item.selectedColor ?? undefined,
      })),
    });
  } catch (error) {
    console.error("Failed to load cart:", error);
    return NextResponse.json(
      { error: "Không thể tải giỏ hàng." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireUserApi();
  if (denied) return denied;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  try {
    const body = (await request.json()) as { items?: unknown };
    const rawItems = Array.isArray(body.items)
      ? (body.items as unknown[])
      : null;

    if (!rawItems) {
      return NextResponse.json(
        { error: "Dữ liệu giỏ hàng không hợp lệ." },
        { status: 400 },
      );
    }

    if (rawItems.length > MAX_CART_LINES) {
      return NextResponse.json(
        { error: `Giỏ hàng chỉ được chứa tối đa ${MAX_CART_LINES} dòng.` },
        { status: 400 },
      );
    }

    const normalized = rawItems.map((rawItem) => {
      const item = rawItem as Record<string, unknown>;
      const productId = typeof item.productId === "string" ? item.productId : "";
      const quantity = Number(item.quantity);
      const selectedSize =
        typeof item.selectedSize === "string" && item.selectedSize
          ? item.selectedSize
          : null;
      const selectedColor =
        typeof item.selectedColor === "string" && item.selectedColor
          ? item.selectedColor
          : null;

      return {
        productId,
        quantity: Number.isFinite(quantity) ? Math.trunc(quantity) : 0,
        selectedSize,
        selectedColor,
        variantKey: `${selectedSize ?? ""}::${selectedColor ?? ""}`,
      };
    });

    if (
      normalized.some(
        (item) =>
          !item.productId ||
          item.quantity < 1 ||
          item.quantity > MAX_QUANTITY,
      )
    ) {
      return NextResponse.json(
        {
          error: `Mỗi dòng cần có sản phẩm hợp lệ và số lượng từ 1 đến ${MAX_QUANTITY}.`,
        },
        { status: 400 },
      );
    }

    // Gộp các dòng trùng sản phẩm + biến thể.
    const deduped = new Map<string, (typeof normalized)[number]>();
    for (const item of normalized) {
      const key = `${item.productId}::${item.variantKey}`;
      const existing = deduped.get(key);
      deduped.set(
        key,
        existing
          ? {
              ...item,
              quantity: Math.min(existing.quantity + item.quantity, MAX_QUANTITY),
            }
          : item,
      );
    }

    const items = [...deduped.values()];

    const existingProducts = await prisma.product.findMany({
      where: { id: { in: items.map((item) => item.productId) } },
      select: { id: true },
    });

    if (existingProducts.length !== new Set(items.map((i) => i.productId)).size) {
      return NextResponse.json(
        { error: "Có sản phẩm không còn tồn tại trong hệ thống." },
        { status: 400 },
      );
    }

    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { userId: user.id } }),
      prisma.cartItem.createMany({
        data: items.map((item) => ({
          userId: user.id,
          productId: item.productId,
          quantity: item.quantity,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor,
          variantKey: item.variantKey,
        })),
      }),
    ]);

    return NextResponse.json({ ok: true, count: items.length });
  } catch (error) {
    console.error("Failed to sync cart:", error);
    return NextResponse.json(
      { error: "Không thể lưu giỏ hàng." },
      { status: 500 },
    );
  }
}
