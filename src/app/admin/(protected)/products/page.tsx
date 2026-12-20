import { AddProductDialog } from "@/components/admin/add-product-dialog";
import { AdminCombobox } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { ProductsDataTable } from "@/features/admin/products/components/products-table";
import { Notice, PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdminPage } from "@/server/admin/auth";
import { listAdminProducts } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function ProductsAdminPage({ searchParams }: {
  searchParams: Promise<{ q?: string; status?: string; error?: string; saved?: string }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const products = await listAdminProducts(query.q, query.status ?? "all");
  return <>
    <PageHeader eyebrow="Catalogue" title="Products" description="Archive products instead of deleting historical order references." action={<AddProductDialog />} />
    <Notice error={query.error} saved={query.saved} />
    <ValidatedForm validation="productFilter" className="mb-5 grid items-end gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-[1fr_14rem_auto]"><div className="space-y-2"><Label htmlFor="product-search">Search products</Label><Input id="product-search" name="q" className="h-11 rounded-xl bg-white" placeholder="Name, slug or SKU" defaultValue={query.q} /></div><AdminCombobox name="status" label="Product status" defaultValue={query.status ?? "all"} options={[{value:"all",label:"All products"},{value:"active",label:"Available"},{value:"archived",label:"Archived"},{value:"in_stock",label:"In stock"},{value:"out_of_stock",label:"Out of stock"}]} /><SubmitButton className="h-11" size="sm" pendingLabel="Filtering…">Filter</SubmitButton></ValidatedForm>
    <ProductsDataTable data={products.map((product) => ({ id: product.id, name: product.name, slug: product.slug, sku: product.sku, pricePaise: product.price_paise, stockQuantity: product.stock_quantity, reservedQuantity: product.reserved_quantity, active: product.active }))} />
  </>;
}
