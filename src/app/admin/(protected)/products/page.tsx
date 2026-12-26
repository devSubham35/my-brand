import { ListFilters, ListPagination } from "@/components/admin/list-controls";
import { listPage, listPageSize, listSearch, productFilters } from "@/lib/admin-list";
import { z } from "zod";

import { AddProductButton } from "@/components/admin/add-product-button";
import { AddProductForm } from "@/components/admin/add-product-form";
import { ProductEditDrawer } from "@/components/admin/product-edit-drawer";
import { ProductEditorContent } from "@/components/admin/product-editor-content";
import { ProductsDataTable } from "@/features/admin/products/components/products-table";
import { Notice, PageHeader } from "@/components/common/page-header";
import { requireAdminPage } from "@/server/admin/auth";
import { getAdminProduct, getProductImages, listAdminProducts } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function ProductsAdminPage({ searchParams }: {
  searchParams: Promise<{ column?: string; page?: string; pageSize?: string; q?: string | string[]; status?: string | string[]; edit?: string | string[]; create?: string | string[]; error?: string; saved?: string }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const search = listSearch(query.q);
  const status = typeof query.status === "string" && ["in_stock", "out_of_stock", "active", "inactive"].includes(query.status) ? query.status : "all";
  const editId = typeof query.edit === "string" ? z.uuid().safeParse(query.edit) : null;
  const [products, editorProduct, editorImages] = await Promise.all([
    listAdminProducts(search, status, page, query.column, pageSize),
    editId?.success ? getAdminProduct(editId.data) : Promise.resolve(null),
    editId?.success ? getProductImages(editId.data) : Promise.resolve([]),
  ]);
  const createProduct = query.create === "1";
  return <>
    <PageHeader title="Products" action={<AddProductButton />} />
    <Notice error={query.error} saved={query.saved} />
    <ListFilters label="Search products" placeholder="Name, slug or SKU" fields={productFilters} />
    <ProductsDataTable data={products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      imageId: product.image_id,
      pricePaise: product.price_paise,
      compareAtPricePaise: product.compare_at_price_paise,
      stockQuantity: product.stock_quantity,
      reservedQuantity: product.reserved_quantity,
      active: product.active,
    }))} />
    <ListPagination page={page} pageSize={pageSize} total={products[0]?.total_count ?? 0} />
    {createProduct && (
      <ProductEditDrawer title="Add Product" description="Create a product and configure its storefront visibility." actionsId="product-create-actions">
        <AddProductForm />
      </ProductEditDrawer>
    )}
    {!createProduct && editorProduct && (
      <ProductEditDrawer>
        <ProductEditorContent product={editorProduct} images={editorImages} />
      </ProductEditDrawer>
    )}
  </>;
}
