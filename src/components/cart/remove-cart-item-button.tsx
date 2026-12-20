"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RemoveCartItemButton({
  productName,
  onRemove,
  unavailable = false,
  className,
  size = "sm",
}: {
  productName: string;
  onRemove: () => void;
  unavailable?: boolean;
  className?: string;
  size?: "sm" | "default";
}) {
  return (
    <ConfirmationDialog
      title="Remove item?"
      description={`${productName} will be removed from your bag.`}
      confirmLabel="Remove item"
      destructive
      onConfirm={() => {
        onRemove();
        toast.success(unavailable ? "Unavailable item removed from your bag." : `${productName} removed from your bag.`);
      }}
      trigger={
        <Button type="button" variant="ghost" size="icon" className={cn(size === "sm" ? "size-8" : "size-10", "shrink-0 text-muted-foreground hover:bg-red-50 hover:text-red-700", className)} aria-label={`Remove ${productName}`}>
          <Trash2 className={size === "sm" ? "size-3.5" : "size-4"} />
        </Button>
      }
    />
  );
}
