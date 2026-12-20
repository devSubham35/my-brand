"use client";

import { useFormStatus } from "react-dom";

type FormControlsProps = {
  children: React.ReactNode;
  disabled?: boolean;
};

export function FormControls({ children, disabled = false }: FormControlsProps) {
  const { pending } = useFormStatus();
  const isDisabled = disabled || pending;

  return (
    <fieldset disabled={isDisabled} aria-busy={isDisabled} className="contents">
      {children}
    </fieldset>
  );
}
