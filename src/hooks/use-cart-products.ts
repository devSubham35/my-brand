"use client";

import { useQuery } from "@tanstack/react-query";

import {
  cartProductsResponseSchema,
  type CartProductsResponse,
} from "@/lib/cart-contract";

async function fetchCartProducts(ids: string[]): Promise<CartProductsResponse> {
  const response = await fetch("/api/cart/products", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!response.ok) throw new Error("Could not refresh current products.");
  const payload: unknown = await response.json();
  return cartProductsResponseSchema.parse(payload);
}

export function useCartProducts(productIds: string[]) {
  const stableIds = [...productIds].sort();
  return useQuery({
    queryKey: ["cart-products", stableIds],
    queryFn: () => fetchCartProducts(stableIds),
    enabled: stableIds.length > 0,
    staleTime: 30_000,
  });
}
