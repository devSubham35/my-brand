import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  compact?: boolean;
};

export function BrandMark({ className, compact = false }: BrandMarkProps) {
  return compact ? (
    <Image
      src="/brand/bros-makhana-icon.png"
      alt="BROS MAKHANA"
      width={512}
      height={512}
      className={cn("size-10 object-contain", className)}
    />
  ) : (
    <Image
      src="/brand/bros-makhana-horizontal.webp"
      alt="BROS MAKHANA — SNACK LIKE A BRO."
      width={1200}
      height={400}
      className={cn("h-12 w-auto object-contain", className)}
      priority
    />
  );
}
