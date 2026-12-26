"use client";

import { InputForm } from "@/components/ui/input-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState, type ComponentProps, type FormEvent, type RefObject } from "react";
import { useForm, type Resolver } from "react-hook-form";

import { adminFormSchemas, type AdminFormSchemaName } from "@/lib/admin-form-schemas";
import { cn } from "@/lib/utils";
import { FormControls } from "@/components/ui/form-controls";

type FormValues = Record<string, unknown>;
type ValidatedFormProps = Omit<ComponentProps<"form">, "onSubmit" | "noValidate"> & {
  validation: AdminFormSchemaName;
  onValidSubmit?: (form: HTMLFormElement) => void | Promise<void>;
  formRef?: RefObject<HTMLFormElement | null>;
};

export function ValidatedForm({ validation, onValidSubmit, formRef, children, className, onReset, ...props }: ValidatedFormProps) {
  const bypassValidation = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const schema = adminFormSchemas[validation];
  const { reset, trigger, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
  });
  const messages = Object.values(errors).flatMap((error) => typeof error?.message === "string" ? [error.message] : []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    if (bypassValidation.current) {
      bypassValidation.current = false;
      return;
    }
    event.preventDefault();
    const form = event.currentTarget;
    form.querySelectorAll("[aria-invalid='true']").forEach((element) => element.removeAttribute("aria-invalid"));
    const values = Object.fromEntries(new FormData(form).entries());
    reset(values);
    const valid = await trigger();
    if (!valid) {
      const result = schema.safeParse(values);
      const fieldName = result.success ? undefined : result.error.issues[0]?.path[0];
      if (typeof fieldName === "string") {
        const control = form.elements.namedItem(fieldName);
        if (control instanceof HTMLElement) {
          control.setAttribute("aria-invalid", "true");
          control.focus();
        }
      }
      return;
    }
    if (onValidSubmit) {
      setIsSubmitting(true);
      try {
        await onValidSubmit(form);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    // Browsers can ignore requestSubmit while the original submit is still dispatching.
    window.setTimeout(() => {
      if (!form.isConnected) return;
      bypassValidation.current = true;
      form.requestSubmit();
    }, 0);
  };

  const handleReset = (event: FormEvent<HTMLFormElement>) => {
    event.currentTarget.querySelectorAll("[aria-invalid='true']").forEach((element) => element.removeAttribute("aria-invalid"));
    reset();
    onReset?.(event);
  };

  return (
    <InputForm {...props} ref={formRef} noValidate onReset={handleReset} onSubmit={(event) => void submit(event)} className={cn(className)}>
      <FormControls disabled={isSubmitting}>
        {messages.length > 0 && (
          <div role="alert" className="col-span-full rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-800">
            <p>Correct the following before continuing:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">{messages.map((message) => <li key={message}>{message}</li>)}</ul>
          </div>
        )}
        {children}
      </FormControls>
    </InputForm>
  );
}
