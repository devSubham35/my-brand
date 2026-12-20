"use client";

import { useMemo } from "react";

import { useCartProducts } from "@/hooks/use-cart-products";
import { useCartStore } from "@/stores/cart-store";

export function useCartDetails() {
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const productIds = items.map((item) => item.productId);
  const productsQuery = useCartProducts(productIds);

  const productMap = useMemo(
    () => new Map((productsQuery.data?.products ?? []).map((product) => [product.id, product])),
    [productsQuery.data?.products],
  );
  const availableLines = items.flatMap((item) => {
    const product = productMap.get(item.productId);
    return product ? [{ ...item, product }] : [];
  });
  const unavailableItems = items.filter((item) => !productMap.has(item.productId));
  const hasInvalidQuantity = availableLines.some(
    ({ product, quantity }) => quantity > product.stockQuantity,
  );
  const canCheckout =
    availableLines.length > 0 &&
    unavailableItems.length === 0 &&
    !hasInvalidQuantity;
  const subtotalPaise = availableLines.reduce(
    (total, { product, quantity }) => total + product.pricePaise * quantity,
    0,
  );

  return {
    items,
    setQuantity,
    removeItem,
    productsQuery,
    availableLines,
    unavailableItems,
    canCheckout,
    subtotalPaise,
  };
}
