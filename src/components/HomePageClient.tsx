"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Star, Heart, ShoppingCart, SlidersHorizontal, ArrowUpDown, RefreshCw, Eye } from "lucide-react";
import { Product, CATEGORIES as STATIC_CATEGORIES } from "@/data/products";
import { useCart } from "@/context/CartContext";

export default function HomePageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();

  // Filters state
  const categoryParam = searchParams.get("category") || "all";
  const searchParam = searchParams.get("search") || "";

  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [searchQuery, setSearchQuery] = useState(searchParam);
  const [sortBy, setSortBy] = useState("default");
  const [maxPrice, setMaxPrice] = useState(4000000);
  const [showFilters, setShowFilters] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState(STATIC_CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        setLoading(true);
        const urlParams = new URLSearchParams();
        if (selectedCategory && selectedCategory !== "all") {
          urlParams.set("category", selectedCategory);
        }
        if (searchQuery) {
          urlParams.set("search", searchQuery);
        }
        
        const [productsRes, categoriesRes] = await Promise.all([
          fetch(`/api/products?${urlParams.toString()}`),
          fetch("/api/categories")
        ]);
        
        if (productsRes.ok) {
          const productsData = await productsRes.json();
          setProducts(productsData);
        }
        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          setCategories(categoriesData);
        }
      } catch (error) {
        console.error("Error fetching data from API:", error);
      } finally {
        setLoading(false);
      }
    };
    
    if (mounted) {
      fetchCatalog();
    }
  }, [selectedCategory, searchQuery, mounted]);

  // Sync state with URL params
  useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    setSearchQuery(searchParam);
  }, [searchParam]);

  // Handle category change
  const handleCategorySelect = (categoryId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (categoryId === "all") {
      params.delete("category");
    } else {
      params.set("category", categoryId);
    }
    router.push(`/?${params.toString()}`);
  };

  // Reset all filters
  const handleResetFilters = () => {
    router.push("/");
    setSortBy("default");
    setMaxPrice(4000000);
  };

  // Quick Add to Cart with toast notification
  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Choose first color and size if available
    const defaultColor = product.colors && product.colors.length > 0 ? product.colors[0].name : undefined;
    const defaultSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : undefined;
    
    addToCart(product, 1, defaultSize, defaultColor);
    
    setNotification(`Đã thêm "${product.name}" vào giỏ hàng!`);
    setTimeout(() => setNotification(null), 3000);
  };

  // Toggle Wishlist
  const handleWishlistToggle = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  // Filter & Sort products logic
  const filteredProducts = products.filter((product) => {
    const matchesPrice = product.price <= maxPrice;
    return matchesPrice;
  }).sort((a, b) => {
    if (sortBy === "price-asc") return a.price - b.price;
    if (sortBy === "price-desc") return b.price - a.price;
    if (sortBy === "rating") return b.rating.rate - a.rating.rate;
    return 0; // default
  });

  // Featured products
  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);
  };

  return (
    <div className="flex flex-col w-full pb-16">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg animate-bounce dark:bg-white dark:text-zinc-900 font-medium">
          <ShoppingCart className="h-4 w-4 text-indigo-400 dark:text-indigo-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 py-20 lg:py-24 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.1),transparent)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="flex flex-col items-start text-left max-w-xl gap-6">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
              Bộ sưu tập Hè 2026
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
              Nâng Tầm <br/>
              <span className="bg-gradient-to-r from-amber-200 to-yellow-400 bg-clip-text text-transparent">
                Phong Cách Sống
              </span>
            </h1>
            <p className="text-lg text-indigo-100 leading-relaxed">
              Trải nghiệm các sản phẩm công nghệ tiên tiến và thời trang chất lượng cao được thiết kế tỉ mỉ cho cuộc sống hiện đại của bạn.
            </p>
            <div className="flex flex-wrap gap-4 mt-2">
              <button
                onClick={() => {
                  const element = document.getElementById("products-section");
                  element?.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-indigo-600 shadow-md hover:bg-zinc-100 transition-all hover:scale-105"
              >
                Mua ngay
              </button>
              <Link
                href="/?category=clothing"
                className="rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-semibold hover:bg-white/20 transition-all"
              >
                Xem danh mục thời trang
              </Link>
            </div>
          </div>

          {/* Banner Graphic or Product Showcase */}
          <div className="relative w-full max-w-md h-[280px] md:h-[350px] flex items-center justify-center">
            <div className="absolute w-[240px] h-[240px] bg-white/10 rounded-full blur-3xl animate-pulse" />
            <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-white/10">
              <Image
                src="https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80"
                alt="Sneaker Showcase"
                fill
                priority
                className="object-cover transition-transform duration-700 hover:scale-110"
                sizes="(max-width: 768px) 100vw, 450px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-6">
                <span className="text-xs font-semibold text-amber-300">Sản phẩm bán chạy</span>
                <h3 className="text-lg font-bold text-white">Giày Sneaker Streetwear Retro</h3>
                <p className="text-sm text-zinc-200">1.250.000 đ</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products (Sản phẩm nổi bật) */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Sản phẩm nổi bật
          </h2>
          <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
            Xem tất cả
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <Link key={product.id} href={`/product/${product.id}`} className="group relative flex flex-col rounded-xl border border-zinc-200/60 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 group-hover:opacity-90">
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 250px"
                />
                
                {/* Wishlist Button */}
                <button
                  onClick={(e) => handleWishlistToggle(e, product)}
                  className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 shadow-sm backdrop-blur-xs transition-colors hover:bg-white text-zinc-500 hover:text-rose-500 dark:bg-zinc-800/90 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <Heart
                    className={`h-4 w-4 transition-all ${
                      mounted && isInWishlist(product.id) ? "fill-rose-500 text-rose-500 scale-110" : ""
                    }`}
                  />
                </button>
              </div>

              <div className="mt-4 flex flex-col flex-1 justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">
                    <span className="uppercase font-semibold tracking-wider">
                      {categories.find(c => c.id === product.category)?.name}
                    </span>
                    <span>•</span>
                    <div className="flex items-center text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      <span className="ml-0.5 text-zinc-600 dark:text-zinc-400 font-medium">
                        {product.rating.rate}
                      </span>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-800 line-clamp-1 dark:text-zinc-100">
                    {product.name}
                  </h3>
                </div>
                
                <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div>
                    <span className="text-sm font-black text-zinc-900 dark:text-white">
                      {formatPrice(product.price)}
                    </span>
                    {product.originalPrice && (
                      <span className="block text-xs text-zinc-400 line-through">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={(e) => handleQuickAdd(e, product)}
                    className="rounded-full bg-indigo-50 p-2 text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-500 dark:hover:text-white"
                    aria-label="Quick add to cart"
                  >
                    <ShoppingCart className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Catalog Section */}
      <section id="products-section" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Danh mục sản phẩm
            </h2>
            <p className="text-sm text-zinc-500">
              {searchParam && `Kết quả tìm kiếm cho "${searchParam}" (${filteredProducts.length} sản phẩm)`}
              {!searchParam && `Khám phá các sản phẩm đa dạng (${filteredProducts.length} sản phẩm)`}
            </p>
          </div>

          {/* Filtering Bar */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
            {/* Category Pills */}
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    selectedCategory === cat.id
                      ? "bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
                      : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800 dark:hover:bg-zinc-800"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Filter and Sort togglers */}
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                  showFilters
                    ? "border-indigo-600 bg-indigo-50 text-indigo-600 dark:border-indigo-500 dark:bg-indigo-950/20 dark:text-indigo-400"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Bộ lọc
              </button>

              <div className="relative flex items-center gap-1">
                <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs font-medium text-zinc-600 outline-none hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <option value="default">Sắp xếp: Mặc định</option>
                  <option value="price-asc">Giá: Thấp đến Cao</option>
                  <option value="price-desc">Giá: Cao đến Thấp</option>
                  <option value="rating">Đánh giá cao nhất</option>
                </select>
              </div>
            </div>
          </div>

          {/* Expandable Filter Box */}
          {showFilters && (
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/50 flex flex-wrap gap-8 items-end animate-fadeIn">
              <div className="flex flex-col gap-2 min-w-[200px] flex-1">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Giá tối đa: {formatPrice(maxPrice)}
                </label>
                <input
                  type="range"
                  min={200000}
                  max={4000000}
                  step={50000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer rounded-lg bg-zinc-200 accent-indigo-600 dark:bg-zinc-800"
                />
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>200.000 đ</span>
                  <span>4.000.000 đ</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleResetFilters}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Đặt lại
                </button>
              </div>
            </div>
          )}

          {/* Product Grid Catalog */}
          {loading && products.length === 0 ? (
            <div className="flex justify-center items-center py-16 w-full col-span-full">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-indigo-600"></div>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <div key={product.id} className="group relative flex flex-col rounded-xl border border-zinc-200/60 bg-white p-3 shadow-xs hover:shadow-md transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900">
                  <Link href={`/product/${product.id}`} className="block relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 group-hover:opacity-90">
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 250px"
                    />

                    {/* Quick view icon overlay on hover */}
                    <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <div className="rounded-full bg-white/90 p-2.5 shadow-md backdrop-blur-xs text-zinc-700 transform translate-y-2 group-hover:translate-y-0 transition-transform">
                        <Eye className="h-5 w-5" />
                      </div>
                    </div>
                  </Link>
                  
                  {/* Wishlist Button */}
                  <button
                    onClick={(e) => handleWishlistToggle(e, product)}
                    className="absolute right-6 top-6 z-10 rounded-full bg-white/95 p-2 shadow-xs transition-colors hover:bg-white text-zinc-500 hover:text-rose-500 dark:bg-zinc-800/90 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <Heart
                      className={`h-4 w-4 transition-all ${
                        mounted && isInWishlist(product.id) ? "fill-rose-500 text-rose-500 scale-110" : ""
                      }`}
                    />
                  </button>

                  <div className="mt-4 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">
                        <span className="uppercase font-semibold tracking-wider">
                          {categories.find(c => c.id === product.category)?.name}
                        </span>
                        <span>•</span>
                        <div className="flex items-center text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          <span className="ml-0.5 text-zinc-600 dark:text-zinc-400 font-medium">
                            {product.rating.rate}
                          </span>
                        </div>
                      </div>
                      <Link href={`/product/${product.id}`}>
                        <h3 className="text-sm font-bold text-zinc-800 line-clamp-1 hover:text-indigo-600 dark:text-zinc-100 dark:hover:text-indigo-400 transition-colors">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>
                    
                    <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <div>
                        <span className="text-sm font-black text-zinc-900 dark:text-white">
                          {formatPrice(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="block text-xs text-zinc-400 line-through">
                            {formatPrice(product.originalPrice)}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={(e) => handleQuickAdd(e, product)}
                        className="rounded-full bg-indigo-50 p-2 text-indigo-600 transition-all hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-500 dark:hover:text-white"
                        aria-label="Quick add to cart"
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="rounded-full bg-zinc-100 p-4 dark:bg-zinc-900">
                <SlidersHorizontal className="h-8 w-8 text-zinc-400" />
              </div>
              <h3 className="mt-4 text-base font-bold text-zinc-900 dark:text-white">
                Không tìm thấy sản phẩm
              </h3>
              <p className="mt-1 text-sm text-zinc-500 max-w-xs">
                Không tìm thấy mặt hàng nào phù hợp với bộ lọc hiện tại của bạn. Thử thay đổi các tùy chọn lọc hoặc tìm kiếm lại.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-6 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
              >
                Đặt lại toàn bộ bộ lọc
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
