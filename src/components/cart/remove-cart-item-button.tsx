"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RemoveCartItemButton({
  productName,
  onRemove,
  className,
  size = "sm",
}: {
  productName: string;
  onRemove: () => void;
  className?: string;
  size?: "sm" | "default";
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(size === "sm" ? "size-8" : "size-10", "shrink-0 text-muted-foreground hover:bg-red-50 hover:text-red-700", className)}
      aria-label={`Remove ${productName}`}
      onClick={onRemove}
    >
      <Trash2 className={size === "sm" ? "size-3.5" : "size-4"} />
    </Button>
  );
}
