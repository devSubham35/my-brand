"use client";

import { create } from "zustand";

type CartDrawerState = {
  open: boolean;
  returnFocusElement: HTMLElement | null;
  setOpen: (open: boolean) => void;
  openFrom: (element: HTMLElement) => void;
  clearReturnFocus: () => void;
};

export const useCartDrawerStore = create<CartDrawerState>((set) => ({
  open: false,
  returnFocusElement: null,
  setOpen: (open) => set({ open }),
  openFrom: (returnFocusElement) => set({ open: true, returnFocusElement }),
  clearReturnFocus: () => set({ returnFocusElement: null }),
}));
