"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_WISHLIST_ITEMS = 50;

type WishlistState = {
  productIds: string[];
  toggleProduct: (productId: string) => boolean;
  removeProduct: (productId: string) => void;
};

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      productIds: [],
      toggleProduct: (productId) => {
        const isSaved = get().productIds.includes(productId);
        set((state) => ({
          productIds: isSaved
            ? state.productIds.filter((id) => id !== productId)
            : [productId, ...state.productIds].slice(0, MAX_WISHLIST_ITEMS),
        }));
        return !isSaved;
      },
      removeProduct: (productId) =>
        set((state) => ({
          productIds: state.productIds.filter((id) => id !== productId),
        })),
    }),
    {
      name: "bros-makhana-wishlist",
      version: 1,
      partialize: (state) => ({ productIds: state.productIds }),
    },
  ),
);
