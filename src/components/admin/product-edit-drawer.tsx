"use client";

import { ArrowLeft } from "lucide-react";
import { withoutDrawerParams } from "@/lib/drawer-url";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function ProductEditDrawer({
  children,
  title = "Edit Product",
  description = "Edit product information, status and images.",
  actionsId = "product-edit-actions",
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actionsId?: string;
}) {
  const router = useRouter();

  return (
    <Dialog open onOpenChange={(open) => {
      if (open) return;
      const href = withoutDrawerParams(window.location.href, "edit", "create", "error", "saved");
      router.replace(href, { scroll: false });
    }}>
      <DialogContent
        showCloseButton={false}
        aria-describedby="product-edit-drawer-description"
        className="inset-y-0 right-0 left-auto top-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 bg-background p-0 shadow-2xl duration-300 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-right-full sm:w-[80vw] sm:max-w-none"
      >
        <header className="flex min-h-18 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-primary/10 bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="icon" className="-ml-2 shrink-0" aria-label="Back to products">
                <ArrowLeft className="size-5" aria-hidden />
              </Button>
            </DialogClose>
            <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-primary sm:text-3xl">{title}</DialogTitle>
            <DialogDescription id="product-edit-drawer-description" className="sr-only">{description}</DialogDescription>
          </div>
          <div id={actionsId} className="ml-auto min-w-0" />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
