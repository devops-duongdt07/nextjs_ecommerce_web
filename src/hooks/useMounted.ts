import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Trả về `false` khi render trên server và lúc hydrate, `true` sau khi đã chạy
 * ở client. Dùng để tránh lệch hydration với dữ liệu chỉ có ở client
 * (localStorage: giỏ hàng, wishlist).
 *
 * Thay cho pattern `useEffect(() => setMounted(true), [])`, vốn bị rule
 * `react-hooks/set-state-in-effect` cấm.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
