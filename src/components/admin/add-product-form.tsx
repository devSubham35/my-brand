"use client";

import { FormButton, InputForm } from "@/components/ui/input-form";
import { LoaderCircle, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ImagePicker, useProductImages } from "./product-image-manager";
import { ProductFormFields, ProductStatusFields } from "@/components/admin/product-form-fields";
import { FormControls } from "@/components/ui/form-controls";
import { productAdminFormSchema } from "@/lib/admin-form-schemas";

export function AddProductForm() {
  const router = useRouter();
  const gallery = useProductImages();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [actionsContainer, setActionsContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setActionsContainer(document.getElementById("product-create-actions"));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const submit = async (form: HTMLFormElement) => {
    if (pending) return;
    const formData = new FormData(form);
    const parsed = productAdminFormSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0];
      const control = firstField ? form.elements.namedItem(firstField) : null;
      if (control instanceof HTMLElement) control.focus();
      return;
    }

    setErrors({});
    setPending(true);
    try {
      gallery.appendTo(formData);
      const response = await fetch("/api/admin/products", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Product created successfully.");
      router.replace("/admin/products");
      router.refresh();
    } catch {
      toast.error("The product could not be created. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <InputForm id="product-create-form" ref={formRef} noValidate onSubmit={(event) => { event.preventDefault(); void submit(event.currentTarget); }} className="grid gap-6 rounded-2xl bg-white p-5 shadow-sm lg:p-7">
        <FormControls disabled={pending}>
          <ProductFormFields errors={errors} showStatusFields={false} />
        </FormControls>
        {actionsContainer && createPortal(
          <FormButton type="submit" form="product-create-form" variant="lime" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
            {pending ? "Creating product…" : "Create product"}
          </FormButton>,
          actionsContainer,
        )}
      </InputForm>
      <fieldset disabled={pending} className="space-y-4">
        <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm" aria-labelledby="new-product-status-title">
          <h2 id="new-product-status-title" className="mb-4 font-black text-primary">Product status</h2>
          <ProductStatusFields formId="product-create-form" />
        </section>
        <section className="rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
          <ImagePicker gallery={gallery} disabled={pending} />
        </section>
      </fieldset>
    </div>
  );
}
