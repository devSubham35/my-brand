"use client";

import { ShieldCheck } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { setAdminVerification } from "@/app/admin/access-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

export function AdminSignInSettings({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const toggle = useRef<HTMLButtonElement>(null);

  function save(next: boolean) {
    startTransition(async () => {
      try {
        await setAdminVerification(next);
        setOpen(false);
        toast.success(next ? "Two-step verification enabled." : "Two-step verification disabled.");
      } catch {
        toast.error("Couldn’t update two-step verification. Please try again.");
      }
    });
  }

  return (
    <section className="mt-6 flex items-start justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <div className="max-w-2xl">
        <h2 id="verification-title" className="flex items-center gap-2 font-black">
          <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />Two-step verification (2FA)
        </h2>
        <p id="verification-help" className="mt-2 text-sm leading-6 text-muted-foreground">
          Require all admins to enter an email code after their password. Changes save immediately and sign out other admin sessions.
        </p>
      </div>
      <Switch ref={toggle} aria-labelledby="verification-title" aria-describedby="verification-help"
        checked={enabled} disabled={pending} aria-busy={pending}
        onCheckedChange={(next) => next ? setOpen(true) : save(false)} />
      <Dialog open={open} onOpenChange={(value) => { if (!pending) setOpen(value); }}>
        <DialogContent className="bg-card sm:max-w-md" showCloseButton={!pending}
          onCloseAutoFocus={(event) => { event.preventDefault(); toggle.current?.focus(); }}>
          <DialogHeader>
            <DialogTitle>Enable two-step verification?</DialogTitle>
            <DialogDescription className="leading-6">
              All admins will need their password and a six-digit email code at the next sign-in.
              Make sure everyone can access their inbox. You’ll stay signed in on this device.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="lime" disabled={pending} onClick={() => save(true)}>
              {pending ? "Enabling…" : "Enable 2FA"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
