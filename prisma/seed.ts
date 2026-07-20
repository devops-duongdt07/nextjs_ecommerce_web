import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PRODUCTS, CATEGORIES } from "./mockData";

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  throw new Error("DATABASE_URL is not defined in environment variables.");
}
const pool = new Pool({ connectionString: dbUrl });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting database seeding on PostgreSQL...");

  // Clear existing data to ensure idempotent seeds
  await prisma.productDetail.deleteMany();
  await prisma.productColor.deleteMany();
  await prisma.productSize.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();

  console.log("Cleaned up existing database records.");

  // Seed Categories
  for (const cat of CATEGORIES) {
    if (cat.id === "all") continue; // 'all' is a frontend-only convenience option
    await prisma.category.create({
      data: {
        id: cat.id,
        name: cat.name,
      },
    });
  }
  console.log("Seeded product categories.");

  // Seed Products and their corresponding sub-models
  for (const prod of PRODUCTS) {
    await prisma.product.create({
      data: {
        id: prod.id,
        name: prod.name,
        price: prod.price,
        originalPrice: prod.originalPrice,
        description: prod.description,
        categoryId: prod.category,
        ratingRate: prod.rating.rate,
        ratingCount: prod.rating.count,
        featured: prod.featured || false,
        images: {
          create: prod.images.map((url) => ({ url })),
        },
        sizes: prod.sizes
          ? {
              create: prod.sizes.map((name) => ({ name })),
            }
          : undefined,
        colors: prod.colors
          ? {
              create: prod.colors.map((color) => ({
                name: color.name,
                hex: color.hex,
              })),
            }
          : undefined,
        details: prod.details
          ? {
              create: prod.details.map((text) => ({ text })),
            }
          : undefined,
      },
    });
  }
  console.log(`Successfully seeded ${PRODUCTS.length} products.`);
  console.log("Seeding script completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
