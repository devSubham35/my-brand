"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import { createProductModalAction } from "@/app/admin/actions";
import { ProductFormFields } from "@/components/admin/product-form-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormControls } from "@/components/ui/form-controls";
import { productAdminFormSchema } from "@/lib/admin-form-schemas";
import { cn } from "@/lib/utils";

const steps = [
  { title: "Basics", description: "Identity and product story" },
  { title: "Commerce", description: "Pack, pricing and stock" },
  { title: "Details", description: "Ingredients and visibility" },
] as const;
const stepFields = [
  ["name", "slug", "sku", "description"],
  ["packSizeGrams", "pricePaise", "compareAtPricePaise", "stockQuantity"],
  ["ingredients", "nutritionServingSizeGrams", "nutritionEnergyKcal", "nutritionProteinGrams", "nutritionCarbohydratesGrams", "nutritionFatGrams", "nutritionFiberGrams", "featured", "active"],
] as const;
type ProductFormValues = Record<string, unknown>;

export function AddProductDialog() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const { reset: resetValidation, trigger, formState: { errors } } = useForm<ProductFormValues>({
    resolver: zodResolver(productAdminFormSchema) as unknown as Resolver<ProductFormValues>,
  });
  const fieldErrors = Object.fromEntries(
    Object.entries(errors).flatMap(([name, error]) => typeof error?.message === "string" ? [[name, error.message]] : []),
  );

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
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      formRef.current?.reset();
      resetValidation();
      setStep(0);
    }
    setOpen(nextOpen);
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
      form.reset();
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild><Button variant="lime"><Plus className="size-4" />Add product</Button></DialogTrigger>
      <DialogContent showCloseButton={!pending} closeButtonClassName="top-3 right-3 grid size-10 place-items-center rounded-full text-white opacity-100 hover:bg-white/15 focus:ring-accent focus:ring-offset-primary data-[state=open]:bg-white/10 data-[state=open]:text-white [&_svg]:size-5" className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl" onInteractOutside={(event) => pending && event.preventDefault()} onEscapeKeyDown={(event) => pending && event.preventDefault()}>
        <div className="border-b border-primary/10 bg-primary px-5 py-5 pr-14 text-primary-foreground sm:px-7">
          <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-white sm:text-3xl">Add a new product</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-white/55">Complete the three steps to create a product.</DialogDescription>
        </div>

        <div className="border-b border-primary/10 bg-card px-4 py-4 sm:px-7">
          <ol className="grid grid-cols-3 gap-2" aria-label="Product creation progress">
            {steps.map((item, index) => (
              <li key={item.title} className="min-w-0">
                <div className={cn("mb-2 h-1 rounded-full", index <= step ? "bg-accent" : "bg-primary/10")} />
                <button type="button" onClick={() => { if (index < step) setStep(index); }} disabled={index > step || pending} aria-current={index === step ? "step" : undefined} className="flex w-full items-start gap-2 text-left disabled:cursor-default">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[0.65rem] font-black", index < step ? "bg-primary text-white" : index === step ? "bg-accent text-primary" : "bg-primary/8 text-primary/40")}>{index < step ? <Check className="size-3.5" /> : index + 1}</span>
                  <span className="min-w-0"><span id={`product-step-${index === 0 ? "basics" : index === 1 ? "commerce" : "details"}`} className="block truncate text-xs font-black text-primary sm:text-sm">{item.title}</span><span className="hidden text-[0.65rem] text-muted-foreground sm:block">{item.description}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <form ref={formRef} noValidate onSubmit={(event) => { event.preventDefault(); void submit(event.currentTarget); }} className="flex min-h-0 flex-1 flex-col">
          <FormControls disabled={pending}>
          <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
            <ProductFormFields activeStep={step} errors={fieldErrors} />
          </div>

          <div className="flex shrink-0 justify-end border-t border-primary/10 bg-card px-5 py-4 sm:px-7">
            <div className="flex items-center justify-end gap-2">
              {step > 0 && <Button type="button" variant="outline" onClick={() => setStep((current) => current - 1)} disabled={pending}><ArrowLeft className="size-4" />Back</Button>}
              {step < steps.length - 1 ? (
                <Button type="button" onClick={() => void nextStep()} disabled={pending}>Next<ArrowRight className="size-4" /></Button>
              ) : (
                <Button type="submit" variant="lime" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}{pending ? "Creating…" : "Create product"}</Button>
              )}
            </div>
          </div>
          </FormControls>
        </form>
      </DialogContent>
    </Dialog>
  );
}
