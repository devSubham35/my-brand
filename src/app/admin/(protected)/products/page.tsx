import { AddProductDialog } from "@/components/admin/add-product-dialog";
import { ProductFilters } from "@/components/admin/product-filters";
import { ProductsDataTable } from "@/features/admin/products/components/products-table";
import { Notice, PageHeader } from "@/components/common/page-header";
import { requireAdminPage } from "@/server/admin/auth";
import { listAdminProducts } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function ProductsAdminPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; status?: string | string[]; error?: string; saved?: string }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const search = typeof query.q === "string" ? query.q.slice(0, 120) : "";
  const status = typeof query.status === "string" && ["in_stock", "out_of_stock", "active", "inactive"].includes(query.status) ? query.status : "all";
  const products = await listAdminProducts(search, status);
  return <>
    <PageHeader title="Products" action={<AddProductDialog />} />
    <Notice error={query.error} saved={query.saved} />
    <ProductFilters key={`${search}:${status}`} initialSearch={search} initialStatus={status} />
    <ProductsDataTable data={products.map((product) => ({ id: product.id, name: product.name, slug: product.slug, sku: product.sku, pricePaise: product.price_paise, compareAtPricePaise: product.compare_at_price_paise, stockQuantity: product.stock_quantity, reservedQuantity: product.reserved_quantity, active: product.active }))} />
  </>;
}
