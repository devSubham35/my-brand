"use client";

import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type ConfirmationDialogProps = {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  pendingLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
};

export function ConfirmationDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  pendingLabel = "Confirming…",
  destructive = false,
  onConfirm,
}: ConfirmationDialogProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!pending) setOpen(nextOpen); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0" onInteractOutside={(event) => pending && event.preventDefault()} onEscapeKeyDown={(event) => pending && event.preventDefault()}>
        <div className="px-6 pb-5 pt-6 pr-14">
          <DialogTitle className="text-xl font-black text-primary">{title}</DialogTitle>
          <DialogDescription className="mt-2 leading-6">{description}</DialogDescription>
        </div>
        <DialogFooter className="border-t border-primary/10 bg-primary/[0.025] px-6 py-4 sm:justify-end">
          <DialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancel</Button></DialogClose>
          <Button type="button" disabled={pending} className={destructive ? "bg-red-700 text-white hover:bg-red-800" : undefined} onClick={() => void confirm()}>
            {pending && <LoaderCircle className="size-4 animate-spin" />}
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
