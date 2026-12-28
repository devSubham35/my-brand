"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { adjustInventoryAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import type { listInventory } from "@/server/admin/service";

type Item = Awaited<ReturnType<typeof listInventory>>[number];

export function StockAdjustment({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save(data: FormData) {
    setSaving(true);
    try {
      await adjustInventoryAction(data);
    } finally {
      setSaving(false);
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => { if (!saving) setOpen(next); }}>
      <DialogTrigger asChild><Button variant="outline" size="sm" aria-label={`Adjust stock for ${item.name}`}>Adjust</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>Adjust stock</DialogTitle>
        <DialogDescription>{item.name} · {item.sku || "No SKU"}</DialogDescription>
        <AdjustmentForm item={item} save={save} saving={saving} />
      </DialogContent>
    </Dialog>
  );
}

function AdjustmentForm({ item, save, saving }: { item: Item; save: (data: FormData) => Promise<void>; saving: boolean }) {
  const [remove, setRemove] = useState(false);
  const [units, setUnits] = useState("");
  const [reason, setReason] = useState("");
  const quantity = Number(units);
  const delta = remove ? -quantity : quantity;
  const valid = Number.isSafeInteger(quantity) && quantity > 0 && (!remove || quantity <= item.available_quantity);
  return (
    <form className="grid gap-4" action={save}>
      <fieldset disabled={saving} className="contents">
      <input type="hidden" name="productId" value={item.id} />
      <input type="hidden" name="quantityChange" value={valid ? delta : ""} />
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Adjustment type">
        {[false, true].map(subtract => {
          const Icon = subtract ? Minus : Plus;
          return <button key={String(subtract)} type="button" aria-pressed={remove === subtract} onClick={() => setRemove(subtract)}
            className="flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold aria-pressed:bg-white aria-pressed:shadow-sm">
            <Icon size={15} />{subtract ? "Remove stock" : "Add stock"}
          </button>;
        })}
      </div>
      <label className="grid gap-1.5 text-sm font-medium">Units to {remove ? "remove" : "add"}
        <Input type="number" required min={1} max={remove ? item.available_quantity : undefined} step={1} value={units} onChange={e => setUnits(e.target.value)} />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">Reason
        <Input name="reason" required minLength={3} maxLength={500} placeholder={remove ? "e.g. Damaged packs" : "e.g. New delivery"} value={reason} onChange={e => setReason(e.target.value)} />
      </label>
      <div aria-live="polite" className="rounded-lg bg-muted/60 p-3 text-sm">
        <div className="flex justify-between gap-2"><span>Available to sell</span><strong>{item.available_quantity}{valid && ` → ${item.available_quantity + delta}`}</strong></div>
        <p className="mt-1 text-xs text-muted-foreground">{item.stock_quantity} on hand · {item.reserved_quantity} reserved</p>
        <p className="text-xs text-muted-foreground">Updated {new Date(item.updated_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</p>
        {remove && quantity > item.available_quantity && <p className="mt-2 text-xs text-rose-800">Only {item.available_quantity} units are available to remove.</p>}
      </div>
      <div className="flex justify-end gap-2">
        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
        <SubmitButton disabled={!valid || reason.trim().length < 3} pendingLabel="Saving…">Save adjustment</SubmitButton>
      </div>
      </fieldset>
    </form>
  );
}
