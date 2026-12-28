"use client";

import { withoutDrawerParams } from "@/lib/drawer-url";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CopyableText } from "@/components/common/copyable-text";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function OrderDrawer({
  reference,
  children,
}: {
  reference: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) router.replace(withoutDrawerParams(window.location.href, "order"), { scroll: false });
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(`details-${reference}`);
          if (trigger) {
            event.preventDefault();
            trigger.focus({ preventScroll: true });
          }
        }}
        className="fixed inset-y-0 right-0 left-auto top-0 flex h-dvh w-full max-w-[34rem] translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0 shadow-xl motion-reduce:animate-none data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-[34rem]"
      >
        <header className="flex shrink-0 items-center gap-3 bg-primary px-3 py-4 text-white sm:px-5">
          <DialogClose
            aria-label="Close order details"
            className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft size={20} />
          </DialogClose>
          <div className="min-w-0">
            <DialogTitle className="font-display text-2xl uppercase">Order details</DialogTitle>
            <div className="mt-1 font-mono text-[11px] font-semibold text-white/90 min-[380px]:text-sm">
              <CopyableText inline value={reference} label="Copy order ID" />
            </div>
          </div>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 [overflow-wrap:anywhere] sm:p-5">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
