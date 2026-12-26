"use client";

import { createContext, useContext, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

const Incomplete = createContext(false);

function hasBlankInput(form: HTMLFormElement) {
  return Array.from(form.elements).some((field) => {
    if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return false;
    if (field.disabled || field.readOnly || !field.name) return false;
    if (field instanceof HTMLInputElement && !["text", "search", "email", "tel", "url", "password", "number"].includes(field.type)) return false;
    // Optional fields can be cleared. Never rewrite entered text, especially passwords.
    return field.value === "" ? field.required : !field.value.trim();
  });
}

export function InputForm({ ref, children, ...props }: ComponentProps<"form">) {
  const form = useRef<HTMLFormElement>(null);
  const [incomplete, setIncomplete] = useState(false);
  useImperativeHandle(ref, () => form.current!, []);

  function refresh() {
    if (form.current) setIncomplete(hasBlankInput(form.current));
  }

  // Recheck when a multi-step form replaces its fields without an input event.
  useLayoutEffect(refresh);

  return (
    <Incomplete.Provider value={incomplete}>
      <form {...props} ref={form} onInputCapture={refresh} onChangeCapture={refresh}
        onResetCapture={() => queueMicrotask(refresh)}
        onSubmitCapture={(event) => {
          if (hasBlankInput(event.currentTarget)) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}>
        {children}
      </form>
    </Incomplete.Provider>
  );
}

export function FormButton({ disabled, ...props }: ComponentProps<typeof Button>) {
  const incomplete = useContext(Incomplete);
  return <Button {...props} disabled={disabled || incomplete} />;
}
