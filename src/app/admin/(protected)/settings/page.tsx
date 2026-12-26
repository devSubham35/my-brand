import { SettingsForm } from "@/components/admin/settings-form";
import { AdminSignInSettings } from "@/components/admin/admin-sign-in-settings";
import { Notice } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminEmailOtpEnabled, requireAdminPage } from "@/server/admin/auth";
import { getStoreSettings } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query = await searchParams;
  const settings = await getStoreSettings();
  if (!settings) throw new Error("Store settings are unavailable.");

  const fieldClassName = "h-11 rounded-[8px] bg-white";
  const textareaClassName = "h-28 field-sizing-fixed resize-none overflow-y-auto rounded-[8px]";
  const panelClassName = "grid min-w-0 gap-5 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2";
  return (
    <>
      <Notice error={query.error} saved={query.saved} />
      <SettingsForm>
        <section className={panelClassName}>
          <div className="sm:col-span-2">
            <h2 className="font-black">Public contact details</h2>
            <p className="mt-1 text-sm text-muted-foreground">These details appear on the Contact page. Leave a field blank to hide it.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-email">Support email</Label>
            <Input id="support-email" className={fieldClassName} name="supportEmail" type="email" defaultValue={settings.support_email} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-phone">Support phone</Label>
            <Input id="support-phone" className={fieldClassName} name="supportPhone" type="tel" inputMode="numeric" aria-describedby="support-phone-help" defaultValue={settings.support_phone} />
            <p id="support-phone-help" className="text-xs text-muted-foreground">10-digit Indian mobile number.</p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="support-hours">Support hours</Label>
            <Input id="support-hours" className={fieldClassName} name="supportHours" maxLength={200} placeholder="e.g. Monday to Friday, 10 am–6 pm IST" defaultValue={settings.support_hours} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="contact-info">Business correspondence</Label>
            <Textarea id="contact-info" name="contactInformation" className={textareaClassName} maxLength={1000} placeholder="Legal business name and full mailing address" defaultValue={settings.contact_information} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="support-instructions">When contacting us</Label>
            <Textarea id="support-instructions" name="supportInstructions" className={textareaClassName} maxLength={1000} defaultValue={settings.support_instructions} />
          </div>
        </section>
        <section className={panelClassName}>
          <h2 className="font-black sm:col-span-2">Store operations</h2>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="store-name">Store name</Label>
            <Input id="store-name" className={fieldClassName} required name="storeName" defaultValue={settings.store_name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="shipping-charge">Default shipping (₹)</Label>
            <div className="relative">
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">₹</span>
              <Input id="shipping-charge" className={`${fieldClassName} pl-8`} name="defaultShippingRupees" type="number" inputMode="decimal" min="0" step="0.01" required defaultValue={(settings.default_shipping_paise / 100).toFixed(2)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="free-shipping">Free shipping threshold (₹)</Label>
            <div className="relative">
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">₹</span>
              <Input id="free-shipping" className={`${fieldClassName} pl-8`} name="freeShippingThresholdRupees" type="number" inputMode="decimal" min="0" step="0.01" required defaultValue={(settings.free_shipping_threshold_paise / 100).toFixed(2)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="low-stock">Low-stock threshold</Label>
            <Input id="low-stock" className={fieldClassName} required name="lowStockThreshold" type="number" min="0" defaultValue={settings.low_stock_threshold} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="announcement">Store announcement</Label>
            <Textarea id="announcement" name="announcement" className={textareaClassName} maxLength={500} aria-describedby="announcement-help" defaultValue={settings.announcement} />
            <p id="announcement-help" className="text-xs text-muted-foreground">Maximum 500 characters.</p>
          </div>
        </section>
      </SettingsForm>
      <div className="grid gap-6 xl:grid-cols-2">
        <AdminSignInSettings enabled={await adminEmailOtpEnabled()} />
      </div>
    </>
  );
}
