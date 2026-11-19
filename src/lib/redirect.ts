/**
 * Chỉ cho phép redirect tới path nội bộ, tránh open redirect
 * (ví dụ `//evil.com` hoặc `https://evil.com`).
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/admin",
): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
