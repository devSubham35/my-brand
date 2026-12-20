"use client";

import type { ReactNode } from "react";

import { useCartDrawerStore } from "@/stores/cart-drawer-store";

export function OpenCartButton({ children, className }: { children: ReactNode; className?: string }) {
  const openFrom = useCartDrawerStore((state) => state.openFrom);

  return <button type="button" className={className} onClick={(event) => openFrom(event.currentTarget)}>{children}</button>;
}
