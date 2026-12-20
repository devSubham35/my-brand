import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Notice, PageHeader } from "@/components/common/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { ProductStatusFields } from "@/components/admin/product-form-fields";
import { ProductImageManager } from "@/components/admin/product-image-manager";
import { Button } from "@/components/ui/button";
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
    <PageHeader
      title="Edit Product"
      beforeTitle={
        <Button type="button" variant="ghost" size="icon" asChild>
          <Link href="/admin/products" aria-label="Back to products"><ArrowLeft className="size-5" /></Link>
        </Button>
      }
      action={<div id="product-edit-actions" />}
    />
    <Notice error={query.error} saved={query.saved} />
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <ProductForm product={product} />
      <div className="space-y-4">
        <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm" aria-labelledby="product-status-title">
          <h2 id="product-status-title" className="mb-4 font-black text-primary">Product status</h2>
          <ProductStatusFields product={product} formId="product-edit-form" />
        </section>
        <ProductImageManager productId={product.id} images={images} />
      </div>
    </div>
  </>;
}
