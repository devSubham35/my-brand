"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { CartProduct } from "@/lib/cart-contract";

const MIN_QUANTITY = 1;
export const MAX_CART_QUANTITY = 10;

export type CartItem = {
  productId: string;
  quantity: number;
  product?: CartProduct;
};

type CartState = {
  items: CartItem[];
  addItem: (product: CartProduct, quantity?: number) => void;
  updateProductSnapshots: (products: CartProduct[]) => void;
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
      addItem: (product, quantity = 1) =>
        set((state) => {
          const requestedQuantity = normalizeQuantity(quantity);
          const existing = state.items.find(
            (item) => item.productId === product.id,
          );

          if (!existing) {
            return {
              items: [
                ...state.items,
                { productId: product.id, quantity: requestedQuantity, product },
              ],
            };
          }

          return {
            items: state.items.map((item) =>
              item.productId === product.id
                ? {
                    ...item,
                    product,
                    quantity: normalizeQuantity(
                      item.quantity + requestedQuantity,
                    ),
                  }
                : item,
            ),
          };
        }),
      updateProductSnapshots: (products) =>
        set((state) => {
          const productsById = new Map(products.map((product) => [product.id, product]));
          return {
            items: state.items.map((item) => ({
              ...item,
              product: productsById.get(item.productId) ?? item.product,
            })),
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
      version: 2,
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
