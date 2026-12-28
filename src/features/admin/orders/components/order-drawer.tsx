"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { CopyableText } from "@/components/common/copyable-text";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { withoutDrawerParams } from "@/lib/drawer-url";

export function OrderDrawer({ reference, email, children }: { reference?: string; email?: string; children: React.ReactNode }) {
  const router = useRouter();

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) router.replace(withoutDrawerParams(window.location.href, "order", "saved", "error"), { scroll: false });
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-0 right-0 left-auto flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 bg-background p-0 shadow-2xl data-[state=open]:slide-in-from-right-full motion-reduce:animate-none sm:max-w-xl"
      >
        <header className="flex shrink-0 items-center gap-3 border-b bg-white px-4 py-3">
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="Back to orders">
              <ArrowLeft className="size-5" />
            </Button>
          </DialogClose>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-bold">Order details</DialogTitle>
            {reference && (
              <div className="text-xs text-muted-foreground">
                <CopyableText value={reference} label="Copy order reference" />
              </div>
            )}
            {email && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Email</span>
                <CopyableText value={email} label="Copy customer email" />
              </div>
            )}
          </div>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 [overflow-wrap:anywhere] sm:p-5">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
