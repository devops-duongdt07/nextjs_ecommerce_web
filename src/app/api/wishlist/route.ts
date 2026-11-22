import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireUserApi } from "@/lib/auth";
import { toProductDTO } from "@/lib/product-mapper";

const MAX_WISHLIST_ITEMS = 200;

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
    const items = await prisma.wishlistItem.findMany({
      where: { userId: user.id },
      include: { product: { include: productInclude } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      items: items.map((item) => toProductDTO(item.product)),
    });
  } catch (error) {
    console.error("Failed to load wishlist:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách yêu thích." },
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
    const body = (await request.json()) as { productIds?: unknown };
    const rawIds = Array.isArray(body.productIds)
      ? (body.productIds as unknown[])
      : null;

    if (!rawIds) {
      return NextResponse.json(
        { error: "Dữ liệu yêu thích không hợp lệ." },
        { status: 400 },
      );
    }

    const productIds = [
      ...new Set(
        rawIds.filter(
          (id: unknown): id is string =>
            typeof id === "string" && id.trim().length > 0,
        ),
      ),
    ];

    if (productIds.length > MAX_WISHLIST_ITEMS) {
      return NextResponse.json(
        { error: `Chỉ được lưu tối đa ${MAX_WISHLIST_ITEMS} sản phẩm yêu thích.` },
        { status: 400 },
      );
    }

    const existingProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true },
    });

    if (existingProducts.length !== productIds.length) {
      return NextResponse.json(
        { error: "Có sản phẩm không còn tồn tại trong hệ thống." },
        { status: 400 },
      );
    }

    await prisma.$transaction([
      prisma.wishlistItem.deleteMany({ where: { userId: user.id } }),
      prisma.wishlistItem.createMany({
        data: productIds.map((productId) => ({
          userId: user.id,
          productId,
        })),
      }),
    ]);

    return NextResponse.json({ ok: true, count: productIds.length });
  } catch (error) {
    console.error("Failed to sync wishlist:", error);
    return NextResponse.json(
      { error: "Không thể lưu danh sách yêu thích." },
      { status: 500 },
    );
  }
}
