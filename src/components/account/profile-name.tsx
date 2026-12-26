"use client";

import { FormButton, InputForm } from "@/components/ui/input-form";
import { LoaderCircle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { updateProfileName } from "@/app/(storefront)/account/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";

export function ProfileName({ name }: { name: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { refetch } = authClient.useSession();

  async function save(data: FormData) {
    setSaving(true);
    setError("");
    try {
      const result = await updateProfileName(String(data.get("name") ?? ""));
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setEditing(false);
      void refetch();
      router.refresh();
    } catch {
      setError("Couldn’t confirm the update. Refresh and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="font-extrabold">{name}</p>
        <Button variant="outline" size="sm" onClick={() => { setDraft(name); setError(""); setEditing(true); }}>
          <Pencil className="size-4" /> Edit name
        </Button>
      </div>
    );
  }

  return (
    <InputForm className="mt-3" onSubmit={event => {
      event.preventDefault();
      void save(new FormData(event.currentTarget));
    }}>
      <Input name="name" aria-label="Full name" autoComplete="name" autoFocus value={draft} onChange={(event) => setDraft(event.target.value)}
        required minLength={2} maxLength={100} disabled={saving} aria-invalid={!!error} className="bg-white" />
      {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <FormButton type="submit" size="sm" disabled={saving || draft.trim() === name.trim()}>
          {saving && <LoaderCircle className="size-4 animate-spin" />}
          {saving ? "Saving…" : "Save name"}
        </FormButton>
        <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setEditing(false)}>Cancel</Button>
      </div>
    </InputForm>
  );
}
