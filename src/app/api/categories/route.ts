import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { name: "asc" },
    });

    const totalProducts = categories.reduce((sum, c) => sum + c._count.products, 0);

    const responseCategories = [
      { id: "all", name: "Tất cả", productCount: totalProducts },
      ...categories.map((c) => ({
        id: c.id,
        name: c.name,
        productCount: c._count.products,
      })),
    ];
    return NextResponse.json(responseCategories);
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = await request.json();
    const { name, id } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên danh mục hợp lệ." },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();
    let categoryId =
      id && typeof id === "string" && id.trim()
        ? slugify(id.trim())
        : slugify(trimmedName);

    if (!categoryId) {
      categoryId = `cat_${Date.now().toString(36)}`;
    }

    if (categoryId === "all") {
      return NextResponse.json(
        { error: "Mã 'all' là mã dành riêng cho hệ thống, vui lòng chọn tên khác." },
        { status: 400 }
      );
    }

    // Check if category already exists
    const existing = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Danh mục với mã '${categoryId}' hoặc tên tương tự đã tồn tại.` },
        { status: 409 }
      );
    }

    const created = await prisma.category.create({
      data: {
        id: categoryId,
        name: trimmedName,
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        name: created.name,
        productCount: 0,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create category:", error);
    return NextResponse.json(
      { error: "Không thể tạo danh mục mới do lỗi hệ thống" },
      { status: 500 }
    );
  }
}

