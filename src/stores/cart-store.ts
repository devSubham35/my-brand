"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const MIN_QUANTITY = 1;
export const MAX_CART_QUANTITY = 10;

export type CartItem = {
  productId: string;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  addItem: (productId: string, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

function normalizeQuantity(quantity: number): number {
  if (!Number.isInteger(quantity)) return MIN_QUANTITY;
  return Math.min(MAX_CART_QUANTITY, Math.max(MIN_QUANTITY, quantity));
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (productId, quantity = 1) =>
        set((state) => {
          const requestedQuantity = normalizeQuantity(quantity);
          const existing = state.items.find(
            (item) => item.productId === productId,
          );

          if (!existing) {
            return {
              items: [
                ...state.items,
                { productId, quantity: requestedQuantity },
              ],
            };
          }

          return {
            items: state.items.map((item) =>
              item.productId === productId
                ? {
                    ...item,
                    quantity: normalizeQuantity(
                      item.quantity + requestedQuantity,
                    ),
                  }
                : item,
            ),
          };
        }),
      setQuantity: (productId, quantity) =>
        set((state) => ({
          items:
            quantity < MIN_QUANTITY
              ? state.items.filter((item) => item.productId !== productId)
              : state.items.map((item) =>
                  item.productId === productId
                    ? { ...item, quantity: normalizeQuantity(quantity) }
                    : item,
                ),
        })),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "phoolpop-cart",
      version: 1,
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
