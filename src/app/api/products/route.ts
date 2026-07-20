import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const featured = searchParams.get("featured");

    // Build dynamic query filters
    const where: any = {};

    if (category && category !== "all") {
      where.categoryId = category;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } }
      ];
    }

    if (featured === "true") {
      where.featured = true;
    }

    const dbProducts = await prisma.product.findMany({
      where,
      include: {
        images: true,
        sizes: true,
        colors: true,
        details: true,
      },
    });

    // Map Prisma models to match the frontend Product interface
    const products = dbProducts.map((p) => ({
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

    return NextResponse.json(products);
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
