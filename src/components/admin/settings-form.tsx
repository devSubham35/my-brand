"use client";

import { RotateCcw, Save } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { createPortal, useFormStatus } from "react-dom";

import { updateSettingsAction } from "@/app/admin/actions";
import { ValidatedForm } from "@/components/admin/validated-form";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

function SettingsActions({ dirty, discard }: { dirty: boolean; discard: () => void }) {
  const { pending } = useFormStatus();
  return (
    <>
      <ConfirmationDialog
        title="Discard changes?"
        description="This restores the last saved settings in both panels."
        confirmLabel="Discard changes"
        destructive
        onConfirm={discard}
        trigger={<Button type="button" variant="outline" disabled={!dirty || pending}><RotateCcw />Discard</Button>}
      />
      <SubmitButton form="store-settings" variant="lime" disabled={!dirty} pendingLabel="Saving…">
        <Save />Save
      </SubmitButton>
    </>
  );
}

export function SettingsForm({ children }: { children: ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const [dirty, setDirty] = useState(false);

  return (
    <>
      <PageHeader title="Settings" action={<div ref={setActions} className="flex justify-end gap-2" />} />
      <ValidatedForm
        id="store-settings"
        formRef={form}
        validation="settings"
        action={updateSettingsAction}
        className="grid items-start gap-6 xl:grid-cols-2"
        onReset={() => setDirty(false)}
        onChange={(event) => {
          setDirty(Array.from(event.currentTarget.elements).some((field) =>
            (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)
            && field.value.trim() !== field.defaultValue.trim()
          ));
        }}
      >
        {children}
        {actions && createPortal(
          <SettingsActions dirty={dirty} discard={() => form.current?.reset()} />,
          actions,
        )}
      </ValidatedForm>
    </>
  );
}
