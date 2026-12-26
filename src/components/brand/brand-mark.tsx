import Image from "next/image";

import brandLogo from "../../../public/brand-assets/Makhana Bros’ Snack Logo.png";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  compact?: boolean;
};

export function BrandMark({ className, compact = false }: BrandMarkProps) {
  return (
    <Image
      src={brandLogo}
      alt="BROS MAKHANA — SNACK LIKE A BRO."
      sizes={compact ? "44px" : "80px"}
      className={cn(compact ? "size-10 shrink-0 object-contain" : "h-12 w-auto object-contain", className)}
      loading="eager"
    />
  );
}
