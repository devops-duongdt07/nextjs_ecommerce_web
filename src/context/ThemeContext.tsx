"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

interface ThemeContextType {
  /** Lựa chọn của người dùng, có thể là "system". */
  theme: Theme;
  /** Theme thực tế đang hiển thị (đã resolve "system"). */
  resolvedTheme: ResolvedTheme;
  /** False trong lần render SSR/hydration, true sau khi chạy ở client. */
  mounted: boolean;
  setTheme: (theme: Theme) => void;
  /** Xoay vòng: light -> dark -> system -> light */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

/** Đọc lựa chọn đã lưu; fallback "system" ở server hoặc khi localStorage bị chặn. */
function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isTheme(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/** true khi đã chạy ở client — dùng để tránh hydration mismatch. */
function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Theo dõi cài đặt theme của OS (chỉ dùng khi người dùng chọn "system"). */
function useSystemTheme(): ResolvedTheme {
  const subscribe = useCallback((onChange: () => void) => {
    const query = window.matchMedia(DARK_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(DARK_QUERY).matches ? "dark" : "light"),
    () => "light",
  );
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readStoredTheme);
  const mounted = useMounted();
  const systemTheme = useSystemTheme();
  const resolvedTheme: ResolvedTheme =
    theme === "system" ? systemTheme : theme;

  // Đồng bộ theme ra DOM (external system) và lưu lựa chọn.
  // Inline script trong layout đã set class "dark" trước first paint,
  // effect này chỉ giữ DOM khớp với React state sau đó.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.style.colorScheme = resolvedTheme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Bỏ qua nếu localStorage bị chặn.
    }
  }, [theme, resolvedTheme]);

  // Đồng bộ khi người dùng đổi theme ở tab khác.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !isTheme(event.newValue)) return;
      setThemeState(event.newValue);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) =>
      current === "light" ? "dark" : current === "dark" ? "system" : "light",
    );
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, mounted, setTheme, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
