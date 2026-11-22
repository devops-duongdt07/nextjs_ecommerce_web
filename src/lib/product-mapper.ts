import type { Prisma } from "@prisma/client";
import type { Product } from "@/data/products";

export type DbProductWithDetails = Prisma.ProductGetPayload<{
  include: { images: true; sizes: true; colors: true; details: true };
}>;

/** Chuyển model Prisma sang kiểu Product dùng ở frontend. */
export function toProductDTO(product: DbProductWithDetails): Product {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    originalPrice: product.originalPrice ?? undefined,
    description: product.description,
    category: product.categoryId,
    images: product.images.map((image) => image.url),
    rating: {
      rate: product.ratingRate,
      count: product.ratingCount,
    },
    sizes:
      product.sizes.length > 0
        ? product.sizes.map((size) => size.name)
        : undefined,
    colors:
      product.colors.length > 0
        ? product.colors.map((color) => ({
            name: color.name,
            hex: color.hex,
          }))
        : undefined,
    featured: product.featured,
    details:
      product.details.length > 0
        ? product.details.map((detail) => detail.text)
        : undefined,
  };
}
