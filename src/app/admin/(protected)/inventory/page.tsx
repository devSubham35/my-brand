import { adjustInventoryAction } from "@/app/admin/actions";
import { ValidatedForm } from "@/components/admin/validated-form";
import { InventoryMovementsDataTable } from "@/features/admin/inventory/components/inventory-movements-table";
import { Notice, PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdminPage } from "@/server/admin/auth";
import { listInventory, listInventoryMovements } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query = await searchParams; const [items, movements] = await Promise.all([listInventory(query.q), listInventoryMovements()]);
  return <><PageHeader eyebrow="Stock control" title="Inventory" description="Available stock excludes active checkout reservations. Every adjustment locks the product row and creates an immutable movement." /><Notice error={query.error} saved={query.saved} />
    <ValidatedForm validation="inventorySearch" className="mb-5 grid items-end gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-[1fr_auto]"><div className="space-y-2"><Label htmlFor="inventory-search">Search inventory</Label><Input id="inventory-search" name="q" className="h-11 rounded-xl bg-white" placeholder="Product or SKU" defaultValue={query.q} /></div><SubmitButton className="h-11" size="sm" pendingLabel="Searching…">Search</SubmitButton></ValidatedForm>
    <div className="grid gap-4 xl:grid-cols-2">{items.map((item) => <article key={item.id} className="rounded-2xl bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><h2 className="font-black text-primary">{item.name}</h2><p className="text-xs text-muted-foreground">{item.sku ?? "No SKU"} · Updated {new Date(item.updated_at).toLocaleString("en-IN")}</p></div>{item.available_quantity <= item.low_stock_threshold && <span className="rounded-full bg-red-100 px-2 py-1 text-[0.65rem] font-black uppercase text-red-800">Low stock</span>}</div><div className="mt-5 grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-muted p-3"><b className="text-xl text-primary">{item.stock_quantity}</b><small className="block text-muted-foreground">Physical</small></div><div className="rounded-xl bg-muted p-3"><b className="text-xl text-primary">{item.reserved_quantity}</b><small className="block text-muted-foreground">Reserved</small></div><div className="rounded-xl bg-secondary p-3"><b className="text-xl text-primary">{item.available_quantity}</b><small className="block text-primary/60">Available</small></div></div><ValidatedForm validation="inventoryAdjustment" action={adjustInventoryAction} className="mt-4 grid items-end gap-2 sm:grid-cols-[8rem_1fr_auto]"><input type="hidden" name="productId" value={item.id} /><div className="space-y-2"><Label htmlFor={`quantity-${item.id}`}>Quantity</Label><Input id={`quantity-${item.id}`} className="h-11 rounded-xl bg-white" name="quantityChange" type="number" placeholder="+ / −" /></div><div className="space-y-2"><Label htmlFor={`reason-${item.id}`}>Reason</Label><Input id={`reason-${item.id}`} className="h-11 rounded-xl bg-white" name="reason" placeholder="Adjustment reason" /></div><SubmitButton className="h-11" size="sm" pendingLabel="Adjusting…">Adjust</SubmitButton></ValidatedForm></article>)}</div>
    <section className="mt-6"><h2 className="mb-3 font-black text-primary">Movement history</h2><InventoryMovementsDataTable data={movements.map((movement) => ({ id: movement.id, productName: movement.product_name, quantityChange: movement.quantity_change, previousQuantity: movement.previous_quantity, newQuantity: movement.new_quantity, reason: movement.reason, adminEmail: movement.admin_email, createdAt: movement.created_at.toISOString() }))} /></section>
  </>;
}
