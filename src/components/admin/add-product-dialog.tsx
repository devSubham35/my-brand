"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import { createProductModalAction } from "@/app/admin/actions";
import { ProductFormFields } from "@/components/admin/product-form-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { productAdminFormSchema } from "@/lib/admin-form-schemas";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "bros-admin-product-draft-v1";
const steps = [
  { title: "Basics", description: "Identity and product story" },
  { title: "Commerce", description: "Pack, pricing and stock" },
  { title: "Details", description: "Ingredients and visibility" },
] as const;
const stepFields = [
  ["name", "slug", "sku", "description"],
  ["packSizeGrams", "pricePaise", "compareAtPricePaise", "stockQuantity", "imageUrl"],
  ["ingredients", "nutritionServingSizeGrams", "nutritionEnergyKcal", "nutritionProteinGrams", "nutritionCarbohydratesGrams", "nutritionFatGrams", "nutritionFiberGrams", "featured", "active"],
] as const;
type ProductFormValues = Record<string, unknown>;

type ProductDraft = {
  values: Record<string, string>;
  featured: boolean;
  active: boolean;
  step: number;
  updatedAt: string;
};

function readDraft(): ProductDraft | null {
  const stored = window.localStorage.getItem(DRAFT_KEY);
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== "object" || parsed === null) return null;
    const draft = parsed as Record<string, unknown>;
    if (typeof draft.values !== "object" || draft.values === null || typeof draft.featured !== "boolean" || typeof draft.active !== "boolean" || typeof draft.updatedAt !== "string") return null;
    const values = Object.fromEntries(
      Object.entries(draft.values).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
    );
    const savedStep = typeof draft.step === "number" && draft.step >= 0 && draft.step < steps.length ? draft.step : 0;
    return { values, featured: draft.featured, active: draft.active, step: savedStep, updatedAt: draft.updatedAt };
  } catch {
    return null;
  }
}

export function AddProductDialog() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [draftUpdatedAt, setDraftUpdatedAt] = useState("");
  const { reset: resetValidation, trigger, formState: { errors } } = useForm<ProductFormValues>({
    resolver: zodResolver(productAdminFormSchema) as unknown as Resolver<ProductFormValues>,
  });
  const validationMessages = Object.values(errors).flatMap((error) => typeof error?.message === "string" ? [error.message] : []);

  const captureDraft = (): ProductDraft | null => {
    const form = formRef.current;
    if (!form) return null;
    const values: Record<string, string> = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string" && key !== "featured" && key !== "active") values[key] = value;
    });
    return {
      values,
      featured: form.querySelector<HTMLButtonElement>('button[name="featured"]')?.dataset.state === "checked",
      active: form.querySelector<HTMLButtonElement>('button[name="active"]')?.dataset.state === "checked",
      step,
      updatedAt: new Date().toISOString(),
    };
  };

  const saveDraft = () => {
    const draft = captureDraft();
    if (!draft) return;
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    setHasDraft(true);
    setDraftUpdatedAt(draft.updatedAt);
  };

  useEffect(() => {
    if (!open) return;
    const timeout = window.setTimeout(() => {
      const draft = readDraft();
      const form = formRef.current;
      if (!draft || !form) return;
      for (const [name, value] of Object.entries(draft.values)) {
        const control = form.elements.namedItem(name);
        if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) control.value = value;
      }
      for (const [name, checked] of [["featured", draft.featured], ["active", draft.active]] as const) {
        const checkbox = form.querySelector<HTMLButtonElement>(`button[name="${name}"]`);
        if (checkbox && (checkbox.dataset.state === "checked") !== checked) checkbox.click();
      }
      setHasDraft(true);
      setDraftUpdatedAt(draft.updatedAt);
      setStep(draft.step);
      toast.info("Product draft restored.");
    });
    return () => window.clearTimeout(timeout);
  }, [open]);

  const validateFields = async (fieldNames?: readonly string[]): Promise<boolean> => {
    const form = formRef.current;
    if (!form) return false;
    form.querySelectorAll("[aria-invalid='true']").forEach((element) => element.removeAttribute("aria-invalid"));
    const values = Object.fromEntries(new FormData(form).entries());
    resetValidation(values);
    const valid = await trigger(fieldNames ? [...fieldNames] : undefined);
    if (valid) return true;

    const result = productAdminFormSchema.safeParse(values);
    const issue = result.success ? undefined : result.error.issues.find((candidate) => {
      const name = candidate.path[0];
      return typeof name === "string" && (!fieldNames || fieldNames.includes(name));
    });
    const fieldName = issue?.path[0];
    if (typeof fieldName === "string") {
      const targetStep = stepFields.findIndex((fields) => (fields as readonly string[]).includes(fieldName));
      if (targetStep >= 0) setStep(targetStep);
      window.requestAnimationFrame(() => {
        const control = form.elements.namedItem(fieldName);
        if (control instanceof HTMLElement) {
          control.setAttribute("aria-invalid", "true");
          control.focus();
        }
      });
    }
    return false;
  };

  const nextStep = async () => {
    if (!await validateFields(stepFields[step])) return;
    saveDraft();
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const discard = () => {
    if (hasDraft && !window.confirm("Discard this product draft? This cannot be undone.")) return;
    window.localStorage.removeItem(DRAFT_KEY);
    formRef.current?.reset();
    setHasDraft(false);
    setDraftUpdatedAt("");
    setStep(0);
    setOpen(false);
    toast.success("Product draft discarded.");
  };

  const submit = async (form: HTMLFormElement) => {
    if (!await validateFields()) return;
    setPending(true);
    try {
      const result = await createProductModalAction(new FormData(form));
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      window.localStorage.removeItem(DRAFT_KEY);
      form.reset();
      setHasDraft(false);
      setDraftUpdatedAt("");
      setStep(0);
      setOpen(false);
      toast.success("Product created successfully.");
      router.refresh();
    } catch {
      toast.error("The product could not be created. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen && !pending) saveDraft(); setOpen(nextOpen); }}>
      <DialogTrigger asChild><Button variant="lime"><Plus className="size-4" />Add product</Button></DialogTrigger>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl" onInteractOutside={(event) => pending && event.preventDefault()} onEscapeKeyDown={(event) => pending && event.preventDefault()}>
        <div className="border-b border-primary/10 bg-primary px-5 py-5 pr-14 text-primary-foreground sm:px-7">
          <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-white sm:text-3xl">Add a new product</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-white/55">Complete the three steps. Your draft stays in this browser until you create or discard it.</DialogDescription>
        </div>

        <div className="border-b border-primary/10 bg-card px-4 py-4 sm:px-7">
          <ol className="grid grid-cols-3 gap-2" aria-label="Product creation progress">
            {steps.map((item, index) => (
              <li key={item.title} className="min-w-0">
                <div className={cn("mb-2 h-1 rounded-full", index <= step ? "bg-accent" : "bg-primary/10")} />
                <button type="button" onClick={() => { if (index < step) setStep(index); }} disabled={index > step || pending} aria-current={index === step ? "step" : undefined} className="flex w-full items-start gap-2 text-left disabled:cursor-default">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[0.65rem] font-black", index < step ? "bg-primary text-white" : index === step ? "bg-accent text-primary" : "bg-primary/8 text-primary/40")}>{index < step ? <Check className="size-3.5" /> : index + 1}</span>
                  <span className="min-w-0"><span className="block truncate text-xs font-black text-primary sm:text-sm">{item.title}</span><span className="hidden text-[0.65rem] text-muted-foreground sm:block">{item.description}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <form ref={formRef} noValidate onSubmit={(event) => { event.preventDefault(); void submit(event.currentTarget); }} onInput={saveDraft} onChange={saveDraft} className="flex min-h-0 flex-1 flex-col">
          <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
            {validationMessages.length > 0 && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-800"><p>Correct the following before continuing:</p><ul className="mt-1 list-disc space-y-0.5 pl-5">{validationMessages.map((message) => <li key={message}>{message}</li>)}</ul></div>}
            <h2 id={`product-step-${step === 0 ? "basics" : step === 1 ? "commerce" : "details"}`} className="mb-5 text-lg font-black text-primary">{steps[step].title}<span className="ml-2 text-sm font-medium text-muted-foreground">{steps[step].description}</span></h2>
            <ProductFormFields activeStep={step} />
          </div>

          <div className="flex shrink-0 flex-col gap-3 border-t border-primary/10 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={discard} disabled={pending} className="text-red-700 hover:bg-red-50 hover:text-red-800"><Trash2 className="size-4" />Discard</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => { saveDraft(); setOpen(false); toast.success("Draft saved."); }} disabled={pending}><Save className="size-4" />Save draft</Button>
              {hasDraft && <span className="hidden text-[0.65rem] font-bold text-muted-foreground lg:inline">Saved {draftUpdatedAt ? new Date(draftUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>}
            </div>
            <div className="flex items-center justify-end gap-2">
              {step > 0 && <Button type="button" variant="outline" onClick={() => setStep((current) => current - 1)} disabled={pending}><ArrowLeft className="size-4" />Back</Button>}
              {step < steps.length - 1 ? (
                <Button type="button" onClick={() => void nextStep()} disabled={pending}>Next<ArrowRight className="size-4" /></Button>
              ) : (
                <Button type="submit" variant="lime" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}{pending ? "Creating…" : "Create product"}</Button>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
