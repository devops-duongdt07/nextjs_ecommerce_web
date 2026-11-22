"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Product } from "@/data/products";
import { createClient } from "@/lib/supabase/client";

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

interface CartContextType {
  cart: CartItem[];
  wishlist: Product[];
  /** Đang đồng bộ dữ liệu với server (chỉ khi đã đăng nhập). */
  isSyncing: boolean;
  addToCart: (product: Product, quantity: number, size?: string, color?: string) => void;
  removeFromCart: (productId: string, size?: string, color?: string) => void;
  updateQuantity: (productId: string, quantity: number, size?: string, color?: string) => void;
  clearCart: () => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  cartTotal: number;
  cartCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "cart";
const WISHLIST_STORAGE_KEY = "wishlist";
const SYNC_DEBOUNCE_MS = 500;

function readLocalCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function readLocalWishlist(): Product[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

function serializeCart(cart: CartItem[]) {
  return cart.map((item) => ({
    productId: item.product.id,
    quantity: item.quantity,
    selectedSize: item.selectedSize,
    selectedColor: item.selectedColor,
  }));
}

async function putJSON(url: string, body: unknown) {
  return fetch(url, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const loadedUserIdRef = useRef<string | null>(null);
  const loadPromiseRef = useRef<Promise<void> | null>(null);
  const cartReadyRef = useRef(false);
  const lastCartPayloadRef = useRef<string>("");
  const lastWishlistPayloadRef = useRef<string>("");

  /**
   * Nạp giỏ/yêu thích của tài khoản từ server (server thắng giỏ khách).
   * Dùng promise cache để nhiều lần gọi (StrictMode, SIGNED_IN + getSession)
   * không chạy song song/trả về sớm khi dữ liệu chưa nạp xong.
   */
  const loadForUser = useCallback((userId: string): Promise<void> => {
    if (loadedUserIdRef.current === userId && loadPromiseRef.current) {
      return loadPromiseRef.current;
    }
    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    cartReadyRef.current = false;
    setAuthUserId(userId);

    // Bỏ dữ liệu giỏ khách trên máy, tránh lẫn với dữ liệu tài khoản.
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
      localStorage.removeItem(WISHLIST_STORAGE_KEY);
    } catch {
      // localStorage có thể bị chặn.
    }

    setIsSyncing(true);

    const task = (async () => {
      try {
        const [cartResponse, wishlistResponse] = await Promise.all([
          fetch("/api/cart", { cache: "no-store" }),
          fetch("/api/wishlist", { cache: "no-store" }),
        ]);

        const cartData = cartResponse.ok ? await cartResponse.json() : { items: [] };
        const wishlistData = wishlistResponse.ok
          ? await wishlistResponse.json()
          : { items: [] };

        const serverCart: CartItem[] = Array.isArray(cartData.items)
          ? cartData.items
          : [];
        const serverWishlist: Product[] = Array.isArray(wishlistData.items)
          ? wishlistData.items
          : [];

        // Ghi nhận payload vừa nạp để effect sync không đẩy ngược lên server.
        lastCartPayloadRef.current = JSON.stringify(serializeCart(serverCart));
        lastWishlistPayloadRef.current = JSON.stringify(
          serverWishlist.map((product) => product.id),
        );

        setCart(serverCart);
        setWishlist(serverWishlist);
      } catch (error) {
        console.error("Failed to load cart/wishlist from server", error);
        lastCartPayloadRef.current = "[]";
        lastWishlistPayloadRef.current = "[]";
        setCart([]);
        setWishlist([]);
      } finally {
        loadedUserIdRef.current = userId;
        cartReadyRef.current = true;
        setIsSyncing(false);
      }
    })();

    loadPromiseRef.current = task;
    return task;
  }, []);

  // Nạp dữ liệu khách từ localStorage và theo dõi trạng thái đăng nhập.
  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const init = async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      const user = data.session?.user;
      if (user) {
        await loadForUser(user.id);
      } else {
        setCart(readLocalCart());
        setWishlist(readLocalWishlist());
      }

      if (active) setIsInitialized(true);
    };

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        loadedUserIdRef.current = null;
        loadPromiseRef.current = null;
        cartReadyRef.current = false;
        setAuthUserId(null);
        lastCartPayloadRef.current = "[]";
        lastWishlistPayloadRef.current = "[]";
        setCart([]);
        setWishlist([]);
        try {
          localStorage.removeItem(CART_STORAGE_KEY);
          localStorage.removeItem(WISHLIST_STORAGE_KEY);
        } catch {
          // Bỏ qua.
        }
        return;
      }

      if (event === "SIGNED_IN" && session?.user) {
        void loadForUser(session.user.id).finally(() => {
          if (active) setIsInitialized(true);
        });
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadForUser]);

  // Khách: lưu vào localStorage.
  useEffect(() => {
    if (!isInitialized || authUserId) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Bỏ qua.
    }
  }, [cart, isInitialized, authUserId]);

  useEffect(() => {
    if (!isInitialized || authUserId) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Bỏ qua.
    }
  }, [wishlist, isInitialized, authUserId]);

  // Đã đăng nhập: debounce rồi đồng bộ lên server.
  useEffect(() => {
    if (!isInitialized || !authUserId || !cartReadyRef.current) return;

    const payload = JSON.stringify(serializeCart(cart));
    if (payload === lastCartPayloadRef.current) return;

    const timer = window.setTimeout(() => {
      void putJSON("/api/cart", { items: serializeCart(cart) })
        .then((response) => {
          if (response.ok) lastCartPayloadRef.current = payload;
        })
        .catch((error) => {
          console.error("Failed to sync cart", error);
        });
    }, SYNC_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [cart, isInitialized, authUserId]);

  useEffect(() => {
    if (!isInitialized || !authUserId || !cartReadyRef.current) return;

    const productIds = wishlist.map((product) => product.id);
    const payload = JSON.stringify(productIds);
    if (payload === lastWishlistPayloadRef.current) return;

    const timer = window.setTimeout(() => {
      void putJSON("/api/wishlist", { productIds })
        .then((response) => {
          if (response.ok) lastWishlistPayloadRef.current = payload;
        })
        .catch((error) => {
          console.error("Failed to sync wishlist", error);
        });
    }, SYNC_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [wishlist, isInitialized, authUserId]);

  const addToCart = (product: Product, quantity: number, size?: string, color?: string) => {
    setCart((prevCart) => {
      const existingItemIndex = prevCart.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedSize === size &&
          item.selectedColor === color
      );

      if (existingItemIndex > -1) {
        const newCart = [...prevCart];
        newCart[existingItemIndex] = {
          ...newCart[existingItemIndex],
          quantity: newCart[existingItemIndex].quantity + quantity,
        };
        return newCart;
      }

      return [...prevCart, { product, quantity, selectedSize: size, selectedColor: color }];
    });
  };

  const removeFromCart = (productId: string, size?: string, color?: string) => {
    setCart((prevCart) =>
      prevCart.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.selectedSize === size &&
            item.selectedColor === color
          )
      )
    );
  };

  const updateQuantity = (productId: string, quantity: number, size?: string, color?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, size, color);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product.id === productId &&
        item.selectedSize === size &&
        item.selectedColor === color
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleWishlist = (product: Product) => {
    setWishlist((prevWishlist) => {
      const exists = prevWishlist.some((item) => item.id === product.id);
      if (exists) {
        return prevWishlist.filter((item) => item.id !== product.id);
      }
      return [...prevWishlist, product];
    });
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((item) => item.id === productId);
  };

  const cartTotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        isSyncing,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        isInWishlist,
        cartTotal,
        cartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
