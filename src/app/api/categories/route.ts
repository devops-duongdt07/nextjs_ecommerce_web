import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany();
    // Prepend the frontend-specific "Tất cả" (All) category
    const responseCategories = [
      { id: "all", name: "Tất cả" },
      ...categories.map((c) => ({ id: c.id, name: c.name })),
    ];
    return NextResponse.json(responseCategories);
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}
