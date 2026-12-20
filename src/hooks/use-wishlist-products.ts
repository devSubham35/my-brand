"use client";

import { useQuery } from "@tanstack/react-query";

import {
  wishlistProductsResponseSchema,
  type WishlistProductsResponse,
} from "@/lib/wishlist-contract";

async function fetchWishlistProducts(ids: string[]): Promise<WishlistProductsResponse> {
  const response = await fetch("/api/wishlist/products", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ids }),
  });

  if (!response.ok) throw new Error("Could not refresh your wishlist.");
  const payload: unknown = await response.json();
  return wishlistProductsResponseSchema.parse(payload);
}

export function useWishlistProducts(productIds: string[]) {
  const stableIds = [...productIds];

  return useQuery({
    queryKey: ["wishlist-products", stableIds],
    queryFn: () => fetchWishlistProducts(stableIds),
    enabled: stableIds.length > 0,
    staleTime: 30_000,
  });
}
