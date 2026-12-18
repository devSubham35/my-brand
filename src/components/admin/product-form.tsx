import { Save } from "lucide-react";

import { saveProductAction } from "@/app/admin/actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";

type ProductValue = {
  id?: string; name?: string; slug?: string; sku?: string | null; description?: string;
  image_url?: string; price_paise?: number; compare_at_price_paise?: number | null;
  pack_size_grams?: number; ingredients?: string[]; stock_quantity?: number;
  featured?: boolean; active?: boolean;
  nutrition?: { servingSizeGrams:number; energyKcal:number; proteinGrams:number; carbohydratesGrams:number; fatGrams:number; fiberGrams:number } | null;
};

export function ProductForm({ product = {} }: { product?: ProductValue }) {
  const action = saveProductAction.bind(null, product.id);
  const inputClassName = "h-11 rounded-xl bg-white";
  const nutritionFields = [
    ["Serving size (g)", "nutritionServingSizeGrams", product.nutrition?.servingSizeGrams],
    ["Energy (kcal)", "nutritionEnergyKcal", product.nutrition?.energyKcal],
    ["Protein (g)", "nutritionProteinGrams", product.nutrition?.proteinGrams],
    ["Carbohydrates (g)", "nutritionCarbohydratesGrams", product.nutrition?.carbohydratesGrams],
    ["Fat (g)", "nutritionFatGrams", product.nutrition?.fatGrams],
    ["Fibre (g)", "nutritionFiberGrams", product.nutrition?.fiberGrams],
  ] as const;

  return <form action={action} className="grid gap-6 rounded-2xl bg-white p-5 shadow-sm lg:grid-cols-2 lg:p-7">
    <div className="space-y-2"><Label htmlFor="product-name">Product name</Label><Input id="product-name" className={inputClassName} name="name" required defaultValue={product.name} /></div>
    <div className="space-y-2"><Label htmlFor="product-slug">Slug</Label><Input id="product-slug" className={inputClassName} name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" aria-describedby="slug-help" defaultValue={product.slug} /><p id="slug-help" className="text-xs text-muted-foreground">Lowercase letters, numbers and hyphens only.</p></div>
    <div className="space-y-2"><Label htmlFor="product-sku">SKU</Label><Input id="product-sku" className={inputClassName} name="sku" defaultValue={product.sku ?? ""} /></div>
    <div className="space-y-2"><Label htmlFor="pack-size">Pack size (grams)</Label><Input id="pack-size" className={inputClassName} name="packSizeGrams" type="number" min="1" required defaultValue={product.pack_size_grams ?? 70} /></div>
    <div className="space-y-2"><Label htmlFor="selling-price">Selling price (paise)</Label><Input id="selling-price" className={inputClassName} name="pricePaise" type="number" min="1" required defaultValue={product.price_paise ?? 19900} /></div>
    <div className="space-y-2"><Label htmlFor="compare-price">Compare-at price (paise)</Label><Input id="compare-price" className={inputClassName} name="compareAtPricePaise" type="number" min="0" defaultValue={product.compare_at_price_paise ?? ""} /></div>
    <div className="space-y-2 lg:col-span-2"><Label htmlFor="image-url">Fallback or primary image URL</Label><Input id="image-url" className={inputClassName} name="imageUrl" required defaultValue={product.image_url ?? "/images/products/pudina-punch.webp"} /></div>
    <div className="space-y-2 lg:col-span-2"><Label htmlFor="product-description">Description</Label><Textarea id="product-description" rows={4} name="description" required minLength={10} defaultValue={product.description} /></div>
    <div className="space-y-2 lg:col-span-2"><Label htmlFor="ingredients">Ingredients</Label><Textarea id="ingredients" rows={3} name="ingredients" required aria-describedby="ingredients-help" defaultValue={product.ingredients?.join(", ")} /><p id="ingredients-help" className="text-xs text-muted-foreground">Separate ingredients with commas.</p></div>
    <fieldset className="grid gap-4 rounded-xl border border-primary/15 p-4 sm:grid-cols-3 lg:col-span-2"><legend className="px-2 text-sm font-black text-primary">Nutrition <span className="font-normal text-muted-foreground">(complete all fields or leave all blank)</span></legend>{nutritionFields.map(([label,name,defaultValue])=><div key={name} className="space-y-2"><Label htmlFor={name} className="text-xs">{label}</Label><Input id={name} className={inputClassName} name={name} type="number" min="0" step="0.1" defaultValue={defaultValue ?? ""}/></div>)}</fieldset>
    <div className="space-y-2"><Label htmlFor="physical-stock">Physical stock {product.id && <span className="font-normal text-muted-foreground">(change in Inventory)</span>}</Label><Input id="physical-stock" className={inputClassName} name="stockQuantity" type="number" min="0" required readOnly={Boolean(product.id)} defaultValue={product.stock_quantity ?? 0} /></div>
    <div className="flex flex-wrap items-end gap-5 pb-2"><div className="flex items-center gap-2"><Checkbox id="featured" name="featured" defaultChecked={product.featured} /><Label htmlFor="featured">Featured</Label></div><div className="flex items-center gap-2"><Checkbox id="active" name="active" defaultChecked={product.active ?? true} /><Label htmlFor="active">Available on storefront</Label></div></div>
    <div className="lg:col-span-2"><SubmitButton variant="lime" pendingLabel="Saving product…"><Save className="size-4" />Save product</SubmitButton></div>
  </form>;
}
