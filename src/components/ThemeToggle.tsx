"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type Theme } from "@/context/ThemeContext";

const THEME_LABEL: Record<Theme, { name: string; next: string }> = {
  light: { name: "Sáng", next: "Tối" },
  dark: { name: "Tối", next: "Hệ thống" },
  system: { name: "Hệ thống", next: "Sáng" },
};

export default function ThemeToggle() {
  const { theme, toggleTheme, mounted } = useTheme();

  // Trước khi đọc được theme đã lưu ở client, render placeholder cùng kích
  // thước để tránh hydration mismatch và không làm nhảy layout.
  if (!mounted) {
    return <div className="h-9 w-9" aria-hidden />;
  }

  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const { name, next } = THEME_LABEL[theme];

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="rounded-full p-2 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
      aria-label={`Giao diện: ${name}. Bấm để chuyển sang ${next}.`}
      title={`Giao diện: ${name} — bấm để chuyển sang ${next}`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
