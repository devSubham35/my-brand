import { Notice, PageHeader } from "@/components/common/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdminPage } from "@/server/admin/auth";

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdminPage();
  const query = await searchParams;
  return <><PageHeader eyebrow="Catalogue" title="New product" description="Stock entered here creates the first auditable inventory movement." /><Notice error={query.error} /><ProductForm /></>;
}
