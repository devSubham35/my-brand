"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updateProductActiveAction } from "@/app/admin/actions";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function ProductStatusToggle({ productId, productName, initialActive, onPendingChange }: {
  productId: string;
  productName: string;
  initialActive: boolean;
  onPendingChange: (id: string, pending: boolean) => void;
}) {
  const [active, setActive] = useState(initialActive);
  const [pending, startTransition] = useTransition();

  const updateStatus = (nextActive: boolean) => {
    const previousActive = active;
    onPendingChange(productId, true);
    setActive(nextActive);
    startTransition(async () => {
      try {
        const result = await updateProductActiveAction(productId, nextActive);
        if (!result.ok) {
          setActive(previousActive);
          toast.error(result.message);
          return;
        }
        toast.success(`${productName} is now ${nextActive ? "active" : "inactive"}.`);
      } catch {
        setActive(previousActive);
        toast.error("Product status could not be updated.");
      } finally {
        onPendingChange(productId, false);
      }
    });
  };

  return (
    <div className="inline-flex items-center gap-2.5">
      {active ? (
        <ConfirmationDialog
          title="Deactivate product?"
          description={`${productName} will be hidden from the storefront.`}
          confirmLabel="Deactivate"
          destructive
          onConfirm={() => updateStatus(false)}
          trigger={<Switch checked onCheckedChange={() => undefined} disabled={pending} aria-label={`Deactivate ${productName}`} />}
        />
      ) : (
        <Switch checked={false} onCheckedChange={updateStatus} disabled={pending} aria-label={`Activate ${productName}`} />
      )}
      <span className={cn("inline-flex min-w-16 justify-center rounded-md border px-2 py-1 text-xs font-bold", active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-100 text-slate-600")}>
        {active ? "Active" : "Inactive"}
      </span>
      {pending && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
    </div>
  );
}
