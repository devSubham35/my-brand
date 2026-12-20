"use client";

import { useSyncExternalStore } from "react";

import { useWishlistStore } from "@/stores/wishlist-store";

const emptyProductIds: string[] = [];

export function useWishlistProductIds(): string[] {
  return useSyncExternalStore(
    useWishlistStore.subscribe,
    () => useWishlistStore.getState().productIds,
    () => emptyProductIds,
  );
}
