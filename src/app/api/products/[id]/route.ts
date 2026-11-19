import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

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

    // Map Prisma models to match the frontend Product interface
    const product = {
      id: dbProduct.id,
      name: dbProduct.name,
      price: dbProduct.price,
      originalPrice: dbProduct.originalPrice ?? undefined,
      description: dbProduct.description,
      category: dbProduct.categoryId,
      images: dbProduct.images.map((img) => img.url),
      rating: {
        rate: dbProduct.ratingRate,
        count: dbProduct.ratingCount,
      },
      sizes: dbProduct.sizes.length > 0 ? dbProduct.sizes.map((s) => s.name) : undefined,
      colors: dbProduct.colors.length > 0 ? dbProduct.colors.map((c) => ({ name: c.name, hex: c.hex })) : undefined,
      featured: dbProduct.featured,
      details: dbProduct.details.length > 0 ? dbProduct.details.map((d) => d.text) : undefined,
    };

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

    const relatedProducts = dbRelated.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      originalPrice: p.originalPrice ?? undefined,
      description: p.description,
      category: p.categoryId,
      images: p.images.map((img) => img.url),
      rating: {
        rate: p.ratingRate,
        count: p.ratingCount,
      },
      sizes: p.sizes.length > 0 ? p.sizes.map((s) => s.name) : undefined,
      colors: p.colors.length > 0 ? p.colors.map((c) => ({ name: c.name, hex: c.hex })) : undefined,
      featured: p.featured,
      details: p.details.length > 0 ? p.details.map((d) => d.text) : undefined,
    }));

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

    const responseProduct = {
      id: updatedProduct.id,
      name: updatedProduct.name,
      price: updatedProduct.price,
      originalPrice: updatedProduct.originalPrice ?? undefined,
      description: updatedProduct.description,
      category: updatedProduct.categoryId,
      images: updatedProduct.images.map((img) => img.url),
      rating: {
        rate: updatedProduct.ratingRate,
        count: updatedProduct.ratingCount,
      },
      sizes: updatedProduct.sizes.length > 0 ? updatedProduct.sizes.map((s) => s.name) : undefined,
      colors: updatedProduct.colors.length > 0 ? updatedProduct.colors.map((c) => ({ name: c.name, hex: c.hex })) : undefined,
      featured: updatedProduct.featured,
      details: updatedProduct.details.length > 0 ? updatedProduct.details.map((d) => d.text) : undefined,
    };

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

