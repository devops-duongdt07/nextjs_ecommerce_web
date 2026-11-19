import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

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

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = await request.json();
    const {
      name,
      price,
      originalPrice,
      description,
      category,
      images = [],
      rating = { rate: 5.0, count: 1 },
      sizes = [],
      colors = [],
      featured = false,
      details = [],
    } = body;

    if (!name || price === undefined || price === null || !category) {
      return NextResponse.json(
        { error: "Vui lòng điền đầy đủ tên sản phẩm, giá và danh mục." },
        { status: 400 }
      );
    }

    // Ensure category exists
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

    const createdProduct = await prisma.product.create({
      data: {
        name: String(name).trim(),
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        description: description ? String(description).trim() : "",
        categoryId: category,
        ratingRate: Number(rating?.rate ?? 5.0),
        ratingCount: Number(rating?.count ?? 1),
        featured: Boolean(featured),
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

    const responseProduct = {
      id: createdProduct.id,
      name: createdProduct.name,
      price: createdProduct.price,
      originalPrice: createdProduct.originalPrice ?? undefined,
      description: createdProduct.description,
      category: createdProduct.categoryId,
      images: createdProduct.images.map((img) => img.url),
      rating: {
        rate: createdProduct.ratingRate,
        count: createdProduct.ratingCount,
      },
      sizes: createdProduct.sizes.length > 0 ? createdProduct.sizes.map((s) => s.name) : undefined,
      colors: createdProduct.colors.length > 0 ? createdProduct.colors.map((c) => ({ name: c.name, hex: c.hex })) : undefined,
      featured: createdProduct.featured,
      details: createdProduct.details.length > 0 ? createdProduct.details.map((d) => d.text) : undefined,
    };

    return NextResponse.json(responseProduct, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}

