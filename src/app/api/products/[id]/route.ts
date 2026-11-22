import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { toProductDTO } from "@/lib/product-mapper";

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const { id } = params;

    const dbProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        sizes: true,
        colors: true,
        details: true,
      },
    });

    if (!dbProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const product = toProductDTO(dbProduct);

    // Get up to 4 related products of the same category (excluding current product)
    const dbRelated = await prisma.product.findMany({
      where: {
        categoryId: dbProduct.categoryId,
        id: { not: id },
      },
      take: 4,
      include: {
        images: true,
        sizes: true,
        colors: true,
        details: true,
      },
    });

    const relatedProducts = dbRelated.map(toProductDTO);

    return NextResponse.json({
      product,
      relatedProducts,
    });
  } catch (error) {
    console.error("Failed to fetch product details:", error);
    return NextResponse.json({ error: "Failed to fetch product details" }, { status: 500 });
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
    const {
      name,
      price,
      originalPrice,
      description,
      category,
      images = [],
      rating,
      sizes = [],
      colors = [],
      featured,
      details = [],
    } = body;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json({ error: "Sản phẩm không tồn tại" }, { status: 404 });
    }

    if (category) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: category },
      });
      if (!categoryExists) {
        await prisma.category.create({
          data: {
            id: category,
            name: category.charAt(0).toUpperCase() + category.slice(1),
          },
        });
      }
    }

    // Update product and replace relations in a transaction
    const updatedProduct = await prisma.$transaction(async (tx) => {
      // Delete existing sub-relations
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productSize.deleteMany({ where: { productId: id } });
      await tx.productColor.deleteMany({ where: { productId: id } });
      await tx.productDetail.deleteMany({ where: { productId: id } });

      // Update product with new relations
      return await tx.product.update({
        where: { id },
        data: {
          name: name !== undefined ? String(name).trim() : undefined,
          price: price !== undefined ? Number(price) : undefined,
          originalPrice: originalPrice !== undefined ? (originalPrice ? Number(originalPrice) : null) : undefined,
          description: description !== undefined ? String(description).trim() : undefined,
          categoryId: category || undefined,
          ratingRate: rating?.rate !== undefined ? Number(rating.rate) : undefined,
          ratingCount: rating?.count !== undefined ? Number(rating.count) : undefined,
          featured: featured !== undefined ? Boolean(featured) : undefined,
          images: {
            create: (images as string[])
              .filter((img) => typeof img === "string" && img.trim().length > 0)
              .map((url) => ({ url: url.trim() })),
          },
          sizes: {
            create: (sizes as string[])
              .filter((s) => typeof s === "string" && s.trim().length > 0)
              .map((sName) => ({ name: sName.trim() })),
          },
          colors: {
            create: (colors as { name: string; hex: string }[])
              .filter((c) => c && c.name && c.hex)
              .map((color) => ({
                name: color.name.trim(),
                hex: color.hex.trim(),
              })),
          },
          details: {
            create: (details as string[])
              .filter((d) => typeof d === "string" && d.trim().length > 0)
              .map((text) => ({ text: text.trim() })),
          },
        },
        include: {
          images: true,
          sizes: true,
          colors: true,
          details: true,
        },
      });
    });

    const responseProduct = toProductDTO(updatedProduct);

    return NextResponse.json(responseProduct);
  } catch (error) {
    console.error("Failed to update product:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const params = await props.params;
    const { id } = params;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json({ error: "Sản phẩm không tồn tại" }, { status: 404 });
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Product deleted successfully", id });
  } catch (error) {
    console.error("Failed to delete product:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}

