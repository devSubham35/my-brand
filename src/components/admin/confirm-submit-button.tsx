"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

export function ConfirmSubmitButton({ children, message }: { children: React.ReactNode; message: string }) {
  const { pending } = useFormStatus();
  return <Button size="sm" variant="outline" type="submit" disabled={pending} aria-busy={pending} onClick={(event) => { if (!window.confirm(message)) event.preventDefault(); }}>{pending ? <><LoaderCircle className="size-3 animate-spin" />Archiving…</> : children}</Button>;
}
