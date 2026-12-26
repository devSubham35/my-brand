"use client";

import { RotateCcw, Save } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal, useFormStatus } from "react-dom";

import { saveProductAction } from "@/app/admin/actions";
import { ProductFormFields, type ProductValue } from "@/components/admin/product-form-fields";
import { ValidatedForm } from "@/components/admin/validated-form";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

function ProductFormActions({ isDirty, onDiscard }: { isDirty: boolean; onDiscard: () => void }) {
  const { pending } = useFormStatus();

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <ConfirmationDialog
        title="Discard changes?"
        description="Your unsaved product changes will be lost."
        confirmLabel="Discard changes"
        destructive
        onConfirm={onDiscard}
        trigger={<Button type="button" variant="outline" disabled={!isDirty || pending}><RotateCcw className="size-4" />Discard changes</Button>}
      />
      <SubmitButton form="product-edit-form" variant="lime" pendingLabel="Saving product…" disabled={!isDirty}><Save className="size-4" />Save product</SubmitButton>
    </div>
  );
}

export function ProductForm({ product = {} }: { product?: ProductValue }) {
  const action = saveProductAction.bind(null, product.id);
  const formRef = useRef<HTMLFormElement>(null);
  const initialFormValue = useRef("");
  const [isDirty, setIsDirty] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const [actionsContainer, setActionsContainer] = useState<HTMLElement | null>(null);

  const formValue = useCallback(() => {
    const form = formRef.current;
    if (!form) return "";
    return JSON.stringify(
      Array.from(new FormData(form).entries(), ([name, value]) => [
        name,
        typeof value === "string" ? value.trim() : `${value.name}:${value.size}:${value.type}`,
      ]),
    );
  }, []);

  const updateDirtyState = useCallback(() => {
    setIsDirty(formValue() !== initialFormValue.current);
  }, [formValue]);

  useEffect(() => {
    initialFormValue.current = formValue();
    const frame = window.requestAnimationFrame(() => {
      setActionsContainer(document.getElementById("product-edit-actions"));
    });
    window.addEventListener("product-form-change", updateDirtyState);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("product-form-change", updateDirtyState);
    };
  }, [formValue, updateDirtyState]);

  const discardChanges = () => {
    setIsDirty(false);
    setResetVersion((version) => version + 1);
  };

  const confirmDiscard = () => {
    formRef.current?.reset();
  };

  return (
    <ValidatedForm id="product-edit-form" formRef={formRef} validation="product" action={action} onChange={updateDirtyState} onReset={discardChanges} className="grid gap-6 rounded-2xl bg-white p-5 shadow-sm lg:p-7">
      <ProductFormFields key={resetVersion} product={product} showStatusFields={false} />
      {actionsContainer && createPortal(
        <ProductFormActions isDirty={isDirty} onDiscard={confirmDiscard} />,
        actionsContainer,
      )}
    </ValidatedForm>
  );
}
