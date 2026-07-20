import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
