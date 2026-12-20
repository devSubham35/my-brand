"use client";

import { useSyncExternalStore } from "react";

import { useCartStore } from "@/stores/cart-store";

export function useCartItemQuantity(productId: string): number {
  return useSyncExternalStore(
    useCartStore.subscribe,
    () => useCartStore.getState().items.find((item) => item.productId === productId)?.quantity ?? 0,
    () => 0,
  );
}
