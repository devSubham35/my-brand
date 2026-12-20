"use client";

import { useEffect, useMemo } from "react";

import { useCartProducts } from "@/hooks/use-cart-products";
import { useCartStore } from "@/stores/cart-store";

export function useCartDetails() {
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateProductSnapshots = useCartStore((state) => state.updateProductSnapshots);
  const productIds = items.map((item) => item.productId);
  const productsQuery = useCartProducts(productIds);

  useEffect(() => {
    if (productsQuery.data?.products) updateProductSnapshots(productsQuery.data.products);
  }, [productsQuery.data?.products, updateProductSnapshots]);

  const productMap = useMemo(() => {
    const snapshots = items.flatMap((item) => item.product ? [[item.productId, item.product] as const] : []);
    const map = new Map(snapshots);
    productsQuery.data?.products.forEach((product) => map.set(product.id, product));
    return map;
  }, [items, productsQuery.data?.products]);
  const availableLines = items.flatMap((item) => {
    const product = productMap.get(item.productId);
    return product ? [{ ...item, product }] : [];
  });
  const authoritativeProductIds = new Set((productsQuery.data?.products ?? []).map((product) => product.id));
  const unavailableItems = productsQuery.isSuccess
    ? items.filter((item) => !authoritativeProductIds.has(item.productId))
    : [];
  const hasInvalidQuantity = availableLines.some(
    ({ product, quantity }) => quantity > product.stockQuantity,
  );
  const canCheckout =
    productsQuery.isSuccess &&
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
    hasLocalDetails: availableLines.length > 0,
  };
}
