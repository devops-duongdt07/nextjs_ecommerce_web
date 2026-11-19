import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const params = await props.params;
    const { id } = params;

    if (id === "all") {
      return NextResponse.json(
        { error: "Không thể xoá danh mục hệ thống" },
        { status: 400 }
      );
    }

    const existingCategory = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!existingCategory) {
      return NextResponse.json(
        { error: "Danh mục không tồn tại" },
        { status: 404 }
      );
    }

    if (existingCategory._count.products > 0) {
      return NextResponse.json(
        {
          error: `Không thể xoá: Danh mục này đang chứa ${existingCategory._count.products} sản phẩm. Vui lòng chuyển hoặc xoá các sản phẩm thuộc danh mục trước.`,
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Đã xoá danh mục thành công",
      id,
    });
  } catch (error) {
    console.error("Failed to delete category:", error);
    return NextResponse.json(
      { error: "Không thể xoá danh mục do lỗi hệ thống" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const params = await props.params;
    const { id } = params;
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên danh mục hợp lệ." },
        { status: 400 }
      );
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { name: name.trim() },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to update category:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật danh mục do lỗi hệ thống" },
      { status: 500 }
    );
  }
}
