import { ProductForm } from "@/components/admin/product-form";
import { ProductStatusFields, type ProductValue } from "@/components/admin/product-form-fields";
import { ProductImageManager } from "@/components/admin/product-image-manager";

type ProductImage = {
  id: string;
  alt_text: string;
  is_primary: boolean;
};

export function ProductEditorContent({ product, images }: { product: ProductValue & { id: string }; images: ProductImage[] }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <ProductForm product={product} />
      <div className="space-y-4">
        <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm" aria-labelledby="product-status-title">
          <h2 id="product-status-title" className="mb-4 font-black text-primary">Product status</h2>
          <ProductStatusFields product={product} formId="product-edit-form" />
        </section>
        <ProductImageManager productId={product.id} images={images} />
      </div>
    </div>
  );
}
