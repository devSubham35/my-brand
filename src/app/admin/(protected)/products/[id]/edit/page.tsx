import { notFound } from "next/navigation";
import { z } from "zod";

import { Notice, PageHeader } from "@/components/common/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { ProductImageManager } from "@/components/admin/product-image-manager";
import { requireAdminPage } from "@/server/admin/auth";
import { getAdminProduct, getProductImages } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  await requireAdminPage();
  const parsed = z.uuid().safeParse((await params).id);
  if (!parsed.success) notFound();
  const [product, images] = await Promise.all([
    getAdminProduct(parsed.data),
    getProductImages(parsed.data),
  ]);
  if (!product) notFound();
  const query = await searchParams;
  return <>
    <PageHeader eyebrow="Catalogue" title={`Edit ${product.name}`} description="Use Inventory for stock changes so every adjustment remains traceable." />
    <Notice error={query.error} saved={query.saved} />
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <ProductForm product={product} />
      <ProductImageManager productId={product.id} images={images} />
    </div>
  </>;
}
