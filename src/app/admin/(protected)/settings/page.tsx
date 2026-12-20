import { updateSettingsAction } from "@/app/admin/actions";
import { ValidatedForm } from "@/components/admin/validated-form";
import { Notice, PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { requireAdminPage } from "@/server/admin/auth";
import { getStoreSettings, listAuditLogs } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query=await searchParams; const [settings,audit]=await Promise.all([getStoreSettings(),listAuditLogs(30)]);
  if(!settings) throw new Error("Store settings are unavailable.");
  const fieldClassName = "h-11 rounded-xl bg-white";
  return <><PageHeader eyebrow="Store configuration" title="Settings" description="Changes affect future checkouts only; existing order totals remain immutable." /><Notice error={query.error} saved={query.saved}/>
    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]"><ValidatedForm validation="settings" action={updateSettingsAction} className="grid gap-5 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="store-name">Store name</Label><Input id="store-name" className={fieldClassName} name="storeName" defaultValue={settings.store_name}/></div><div className="space-y-2"><Label htmlFor="support-email">Support email</Label><Input id="support-email" className={fieldClassName} name="supportEmail" type="email" defaultValue={settings.support_email}/></div><div className="space-y-2"><Label htmlFor="support-phone">Support phone</Label><Input id="support-phone" className={fieldClassName} name="supportPhone" type="tel" inputMode="numeric" aria-describedby="support-phone-help" defaultValue={settings.support_phone}/><p id="support-phone-help" className="text-xs text-muted-foreground">10-digit Indian mobile number.</p></div><div className="space-y-2"><Label htmlFor="shipping-charge">Default shipping (paise)</Label><Input id="shipping-charge" className={fieldClassName} name="defaultShippingPaise" type="number" min="0" defaultValue={settings.default_shipping_paise}/></div><div className="space-y-2"><Label htmlFor="free-shipping">Free shipping threshold (paise)</Label><Input id="free-shipping" className={fieldClassName} name="freeShippingThresholdPaise" type="number" min="0" defaultValue={settings.free_shipping_threshold_paise}/></div><div className="space-y-2"><Label htmlFor="low-stock">Low-stock threshold</Label><Input id="low-stock" className={fieldClassName} name="lowStockThreshold" type="number" min="0" defaultValue={settings.low_stock_threshold}/></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="contact-info">Contact information</Label><Textarea id="contact-info" name="contactInformation" rows={3} defaultValue={settings.contact_information}/></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="announcement">Store announcement</Label><Textarea id="announcement" name="announcement" rows={3} maxLength={500} aria-describedby="announcement-help" defaultValue={settings.announcement}/><p id="announcement-help" className="text-xs text-muted-foreground">Maximum 500 characters.</p></div><div className="sm:col-span-2"><SubmitButton variant="lime" pendingLabel="Saving settings…">Save settings</SubmitButton></div></ValidatedForm>
      <section className="rounded-2xl bg-primary p-5 text-white"><h2 className="font-black">Immutable admin audit</h2><p className="mt-1 text-xs text-white/50">Actions are view-only and never contain passwords, tokens or payment secrets.</p><div className="mt-4 max-h-[38rem] divide-y divide-white/10 overflow-y-auto">{audit.map((entry)=><div key={entry.id} className="py-3 text-sm"><div className="flex justify-between gap-3"><b>{entry.action}</b><time className="text-xs text-white/45">{new Date(entry.created_at).toLocaleString("en-IN")}</time></div><p className="mt-1 text-xs text-white/55">{entry.entity_type} · {entry.entity_id} · {entry.admin_email}</p></div>)}{!audit.length&&<p className="py-8 text-center text-sm text-white/50">No admin actions recorded yet.</p>}</div></section></div>
  </>;
}
