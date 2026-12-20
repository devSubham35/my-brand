import { ArrowLeft, RotateCcw, Save } from "lucide-react";
import Link from "next/link";

import { saveProductAction } from "@/app/admin/actions";
import { ProductFormFields, type ProductValue } from "@/components/admin/product-form-fields";
import { ValidatedForm } from "@/components/admin/validated-form";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

export function ProductForm({ product = {} }: { product?: ProductValue }) {
  const action = saveProductAction.bind(null, product.id);

  return (
    <ValidatedForm validation="product" action={action} className="grid gap-6 rounded-2xl bg-white p-5 shadow-sm lg:p-7">
      <ProductFormFields product={product} />
      <div className="flex flex-col-reverse gap-3 border-t border-primary/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" asChild>
            <Link href="/admin/products"><ArrowLeft className="size-4" />Back</Link>
          </Button>
          <Button type="reset" variant="outline">
            <RotateCcw className="size-4" />Discard changes
          </Button>
        </div>
        <SubmitButton variant="lime" pendingLabel="Saving product…"><Save className="size-4" />Save product</SubmitButton>
      </div>
    </ValidatedForm>
  );
}
