"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Home includes the same footer inside its continuous scroll stage. */
export function StorefrontFooter({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? null : children;
}
