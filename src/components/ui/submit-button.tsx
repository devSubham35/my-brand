"use client";

import { FormButton } from "@/components/ui/input-form";
import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

type SubmitButtonProps = React.ComponentProps<typeof FormButton> & {
  pendingLabel?: string;
};

export function SubmitButton({
  children,
  disabled,
  pendingLabel = "Please wait…",
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <FormButton type="submit" disabled={disabled || pending} aria-busy={pending} {...props}>
      {pending ? (
        <>
          <LoaderCircle className="size-4 animate-spin" />
          {pendingLabel}
        </>
      ) : children}
    </FormButton>
  );
}
