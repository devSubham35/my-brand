"use client";

import { LoaderCircle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { updateProfileName } from "@/app/(storefront)/account/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";

export function ProfileName({ name }: { name: string }) {
  const [editing, setEditing] = useState(false);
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
      toast.success(result.message);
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
        <Button variant="outline" size="sm" onClick={() => { setError(""); setEditing(true); }}>
          <Pencil className="size-4" /> Edit name
        </Button>
      </div>
    );
  }

  return (
    <form className="mt-3" onSubmit={event => {
      event.preventDefault();
      void save(new FormData(event.currentTarget));
    }}>
      <Input name="name" aria-label="Full name" autoComplete="name" autoFocus defaultValue={name}
        required minLength={2} maxLength={100} disabled={saving} aria-invalid={!!error} className="bg-white" />
      {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <LoaderCircle className="size-4 animate-spin" />}
          {saving ? "Saving…" : "Save name"}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setEditing(false)}>Cancel</Button>
      </div>
    </form>
  );
}
