"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function ProductEditDrawer({
  children,
  title = "Edit Product",
  description = "Edit product information, status and images.",
  actionsId = "product-edit-actions",
  closeHref = "/admin/products",
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actionsId?: string;
  closeHref?: string;
}) {
  const router = useRouter();

  return (
    <Dialog open onOpenChange={(open) => { if (!open) router.replace(closeHref); }}>
      <DialogContent
        showCloseButton={false}
        aria-describedby="product-edit-drawer-description"
        className="inset-y-0 right-0 left-auto top-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 bg-background p-0 shadow-2xl duration-300 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-right-full sm:w-[80vw] sm:max-w-none"
      >
        <header className="flex min-h-18 shrink-0 items-center justify-between gap-4 border-b border-primary/10 bg-background/95 px-5 py-3 backdrop-blur sm:px-7">
          <div>
            <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-primary sm:text-3xl">{title}</DialogTitle>
            <DialogDescription id="product-edit-drawer-description" className="sr-only">{description}</DialogDescription>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div id={actionsId} />
            <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => router.replace(closeHref)} aria-label="Close product editor">
              <X className="size-5" />
            </Button>
          </div>
        </header>
        <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
