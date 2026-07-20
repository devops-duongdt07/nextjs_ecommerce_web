export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  description: string;
  category: string;
  images: string[];
  rating: {
    rate: number;
    count: number;
  };
  sizes?: string[];
  colors?: ProductColor[];
  featured?: boolean;
  details?: string[];
}

export const CATEGORIES = [
  { id: "all", name: "Tất cả" },
  { id: "clothing", name: "Thời trang" },
  { id: "electronics", name: "Thiết bị điện tử" },
  { id: "shoes", name: "Giày dép" },
  { id: "accessories", name: "Phụ kiện" },
];
