"use client";

import { FormButton } from "@/components/ui/input-form";
import { LoaderCircle } from "lucide-react";
import { useRef } from "react";
import { useFormStatus } from "react-dom";

import { ConfirmationDialog } from "@/components/common/confirmation-dialog";

export function ConfirmSubmitButton({
  children,
  message,
  title = "Confirm action",
  confirmLabel = "Continue",
  pendingLabel = "Submitting…",
  destructive = false,
  variant = "outline",
}: {
  children: React.ReactNode;
  message: string;
  title?: string;
  confirmLabel?: string;
  pendingLabel?: string;
  destructive?: boolean;
  variant?: "outline" | "lime" | "default";
}) {
  const { pending } = useFormStatus();
  const formRef = useRef<HTMLFormElement | null>(null);

  return (
    <ConfirmationDialog
      title={title}
      description={message}
      confirmLabel={confirmLabel}
      pendingLabel={pendingLabel}
      destructive={destructive}
      onConfirm={() => formRef.current?.requestSubmit()}
      trigger={
        <FormButton size="sm" variant={variant} type="button" disabled={pending} aria-busy={pending} onClick={(event) => { formRef.current = event.currentTarget.form; }}>
          {pending ? <><LoaderCircle className="size-3 animate-spin" />{pendingLabel}</> : children}
        </FormButton>
      }
    />
  );
}
