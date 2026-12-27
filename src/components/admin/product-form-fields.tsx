"use client";

import { CircleHelp, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type ProductValue = {
  id?: string; name?: string; slug?: string; sku?: string | null; description?: string;
  price_paise?: number; compare_at_price_paise?: number | null;
  pack_size_grams?: number; ingredients?: string[]; benefits?: string; sample_ingredients?: boolean; stock_quantity?: number;
  featured?: boolean; active?: boolean;
  nutrition?: { servingSizeGrams:number; energyKcal:number; proteinGrams:number; carbohydratesGrams:number; fatGrams:number; fiberGrams:number } | null;
};

const inputClassName = "h-11 rounded-md bg-white";

type ProductFormFieldsProps = {
  product?: ProductValue;
  activeStep?: number;
  errors?: Record<string, string>;
  showStatusFields?: boolean;
};

export function ProductStatusFields({ product = {}, formId }: { product?: ProductValue; formId?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [featured, setFeatured] = useState(product.featured ?? false);
  const [active, setActive] = useState(product.active ?? true);
  const notifyFormChange = () => window.requestAnimationFrame(() => window.dispatchEvent(new Event("product-form-change")));

  useEffect(() => {
    const form = formId
      ? document.getElementById(formId)
      : containerRef.current?.closest("form");
    if (!(form instanceof HTMLFormElement)) return;
    const resetStatus = () => {
      setFeatured(product.featured ?? false);
      setActive(product.active ?? true);
    };
    form.addEventListener("reset", resetStatus);
    return () => form.removeEventListener("reset", resetStatus);
  }, [formId, product.active, product.featured]);

  return (
    <div ref={containerRef} className="space-y-3">
      <input type="hidden" name="featured" form={formId} value={featured ? "on" : ""} />
      <input type="hidden" name="active" form={formId} value={active ? "on" : ""} />
      <div className="flex items-center gap-2">
        <Checkbox id="featured" checked={featured} onCheckedChange={(checked) => { setFeatured(checked === true); notifyFormChange(); }} />
        <Label htmlFor="featured">Featured product</Label>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-lg border border-primary/10 bg-muted/35 px-3 py-2.5">
        <div className="min-w-0">
          <Label htmlFor="active" className="cursor-pointer font-bold">Available on storefront</Label>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {active ? "Active and visible to customers" : "Inactive and hidden from customers"}
          </p>
        </div>
        <Switch
          id="active"
          checked={active}
          aria-label="Product status"
          onCheckedChange={(checked) => {
            setActive(checked);
            notifyFormChange();
          }}
        />
      </div>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="alert" className="text-xs font-bold text-red-700">{message}</p>;
}

function FieldLabel({ htmlFor, label, hint }: { htmlFor: string; label: string; hint: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="rounded-full text-primary/45 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${label} guidance`}>
              <CircleHelp className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>{hint}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

export function ProductFormFields({ product = {}, activeStep, errors = {}, showStatusFields = true }: ProductFormFieldsProps) {
  const [productName, setProductName] = useState(product.name ?? "");
  const slugRef = useRef<HTMLInputElement>(null);
  const canGenerateSlug = productName.trim().length > 0;
  const nutritionFields = [
    ["Serving size (g)", "nutritionServingSizeGrams", product.nutrition?.servingSizeGrams],
    ["Energy (kcal)", "nutritionEnergyKcal", product.nutrition?.energyKcal],
    ["Protein (g)", "nutritionProteinGrams", product.nutrition?.proteinGrams],
    ["Carbohydrates (g)", "nutritionCarbohydratesGrams", product.nutrition?.carbohydratesGrams],
    ["Fat (g)", "nutritionFatGrams", product.nutrition?.fatGrams],
    ["Fibre (g)", "nutritionFiberGrams", product.nutrition?.fiberGrams],
  ] as const;
  const stepClassName = (step: number) => cn("grid gap-5 sm:grid-cols-2", activeStep !== undefined && activeStep !== step && "hidden");
  const generateSlug = () => {
    if (!canGenerateSlug || !slugRef.current) return;
    slugRef.current.value = productName
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    slugRef.current.dispatchEvent(new Event("input", { bubbles: true }));
    slugRef.current.focus();
  };

  return (
    <>
      <section data-product-step="0" className={cn(stepClassName(0), activeStep === undefined && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(12rem,0.7fr)]")} aria-labelledby={activeStep !== undefined ? "product-step-basics" : undefined}>
        <div className="space-y-2"><Label htmlFor="product-name">Product name</Label><Input id="product-name" className={inputClassName} name="name" placeholder="e.g. Pudina Punch" required minLength={2} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "product-name-error" : undefined} defaultValue={product.name} onChange={(event) => setProductName(event.currentTarget.value)} /><FieldError id="product-name-error" message={errors.name} /></div>
        <div className="space-y-2"><FieldLabel htmlFor="product-slug" label="Slug" hint="Use lowercase letters, numbers and hyphens only." /><div className="flex gap-2"><Input ref={slugRef} id="product-slug" className={cn(inputClassName, "flex-1")} name="slug" placeholder="e.g. pudina-punch" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? "product-slug-error" : undefined} defaultValue={product.slug} /><Button type="button" size="sm" variant="outline" className="h-11 shrink-0" disabled={!canGenerateSlug} onClick={generateSlug}><WandSparkles className="size-4" />Generate</Button></div><FieldError id="product-slug-error" message={errors.slug} /></div>
        <div className="space-y-2"><Label htmlFor="product-sku">SKU</Label><Input id="product-sku" className={inputClassName} name="sku" placeholder="e.g. PP-70" aria-invalid={Boolean(errors.sku)} aria-describedby={errors.sku ? "product-sku-error" : undefined} defaultValue={product.sku ?? ""} /><FieldError id="product-sku-error" message={errors.sku} /></div>
        <div className={cn("space-y-2 sm:col-span-2", activeStep === undefined && "lg:col-span-3")}><Label htmlFor="product-description">Description</Label><Textarea id="product-description" rows={4} name="description" placeholder="Write three short lines about flavour, texture and serving suggestions" className="field-sizing-fixed h-24 min-h-24 max-h-24 resize-none" required minLength={10} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "product-description-error" : undefined} defaultValue={product.description} /><FieldError id="product-description-error" message={errors.description} /></div>
      </section>

      <section data-product-step="1" className={stepClassName(1)} aria-labelledby={activeStep !== undefined ? "product-step-commerce" : undefined}>
        <div className="space-y-2"><Label htmlFor="pack-size">Pack size (grams)</Label><Input id="pack-size" className={inputClassName} name="packSizeGrams" type="number" placeholder="e.g. 70" min="1" required aria-invalid={Boolean(errors.packSizeGrams)} aria-describedby={errors.packSizeGrams ? "pack-size-error" : undefined} defaultValue={product.pack_size_grams ?? 70} /><FieldError id="pack-size-error" message={errors.packSizeGrams} /></div>
        <div className="space-y-2"><Label htmlFor="physical-stock">Physical stock {product.id && <span className="font-normal text-muted-foreground">(change in Inventory)</span>}</Label><Input id="physical-stock" className={inputClassName} name="stockQuantity" type="number" placeholder="e.g. 100" min="0" required readOnly={Boolean(product.id)} aria-invalid={Boolean(errors.stockQuantity)} aria-describedby={errors.stockQuantity ? "physical-stock-error" : undefined} defaultValue={product.stock_quantity ?? 0} /><FieldError id="physical-stock-error" message={errors.stockQuantity} /></div>
        <div className="space-y-2"><Label htmlFor="compare-price">Compare-at price (₹)</Label><Input id="compare-price" className={inputClassName} name="compareAtPricePaise" type="number" placeholder="e.g. 249" min="0" step="0.01" aria-invalid={Boolean(errors.compareAtPricePaise)} aria-describedby={errors.compareAtPricePaise ? "compare-price-error" : undefined} defaultValue={product.compare_at_price_paise !== null && product.compare_at_price_paise !== undefined ? product.compare_at_price_paise / 100 : ""} /><FieldError id="compare-price-error" message={errors.compareAtPricePaise} /></div>
        <div className="space-y-2"><Label htmlFor="selling-price">Selling price (₹)</Label><Input id="selling-price" className={inputClassName} name="pricePaise" type="number" placeholder="e.g. 199" min="0.01" step="0.01" required aria-invalid={Boolean(errors.pricePaise)} aria-describedby={errors.pricePaise ? "selling-price-error" : undefined} defaultValue={product.price_paise !== undefined ? product.price_paise / 100 : 199} /><FieldError id="selling-price-error" message={errors.pricePaise} /></div>
      </section>

      <section data-product-step="2" className={stepClassName(2)} aria-labelledby={activeStep !== undefined ? "product-step-details" : undefined}>
        <div className="space-y-2 sm:col-span-2"><FieldLabel htmlFor="ingredients" label="Ingredients" hint="Enter ingredients in pack order, separated by commas. Leave blank until confirmed." /><Textarea id="ingredients" rows={3} name="ingredients" placeholder="e.g. Makhana, pudina seasoning, rock salt" className="field-sizing-fixed h-24 min-h-24 max-h-24 resize-none" aria-invalid={Boolean(errors.ingredients)} aria-describedby={errors.ingredients ? "ingredients-error" : undefined} defaultValue={product.ingredients?.join(", ")} /><FieldError id="ingredients-error" message={errors.ingredients} /></div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ingredient-mode">Ingredient list source</Label>
          <select id="ingredient-mode" name="ingredientMode" className="block rounded-lg border p-2 text-sm"
            defaultValue={product.sample_ingredients ? "sample" : "pack"}>
            <option value="sample">Development sample (preview only)</option>
            <option value="pack">Product pack (publish on storefront)</option>
          </select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <FieldLabel htmlFor="benefits" label="Makhana benefits" hint="Write one point per line. Leave blank to hide this section." />
          <Textarea id="benefits" name="benefits" rows={4} maxLength={2000} defaultValue={product.benefits}
            aria-invalid={Boolean(errors.benefits)} aria-describedby={errors.benefits ? "benefits-error" : undefined} />
          <FieldError id="benefits-error" message={errors.benefits} />
        </div>
        <fieldset className="grid gap-4 rounded-xl border border-primary/15 p-4 sm:col-span-2 sm:grid-cols-3"><legend className="px-2 text-sm font-black text-primary">Nutrition <span className="font-normal text-muted-foreground">(complete all fields or leave all blank)</span></legend>{nutritionFields.map(([label,name,defaultValue])=>{ const errorId = `${name}-error`; return <div key={name} className="space-y-2"><Label htmlFor={name} className="text-xs">{label}</Label><Input id={name} className={inputClassName} name={name} type="number" placeholder={`Enter ${label.toLowerCase()}`} min="0" step="0.1" aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? errorId : undefined} defaultValue={defaultValue ?? ""}/><FieldError id={errorId} message={errors[name]} /></div>; })}</fieldset>
        {showStatusFields && <div className="sm:col-span-2"><ProductStatusFields product={product} /></div>}
      </section>
    </>
  );
}
