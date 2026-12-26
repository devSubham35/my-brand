"use client";

import { FormButton, InputForm } from "@/components/ui/input-form";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { NewPassword } from "@/components/admin/admin-recovery-form";
import { acceptInvitation, invitationDetails } from "./actions";

type Invitation = { email: string; token: string };

export function InvitationForm() {
  const router = useRouter();
  const [invite, setInvite] = useState<Invitation>();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => {
    const token = window.location.hash.slice(1);
    let cancelled = false;
    invitationDetails(token).then((details) => {
      if (cancelled) return;
      if (details) setInvite({ ...details, token });
      else setError("This invitation is invalid, expired or already used. Ask an admin for a new link.");
    }).catch(() => {
      if (!cancelled) setError("Could not load your invitation. Refresh to try again.");
    });
    return () => { cancelled = true; };
  }, []);

  if (!invite) return <p role="status" className="mt-4 text-center text-sm">{error || "Checking your invitation..."}</p>;
  return (
    <InputForm className="mt-5" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setError("");
      start(async () => {
        try {
          const message = await acceptInvitation(invite.token, form);
          if (message) return setError(message);
          toast.success("Invitation accepted. Sign in to continue.");
          router.replace("/admin/login");
        } catch {
          setError("Could not accept the invitation. Please try again later.");
        }
      });
    }}>
      <fieldset disabled={pending} className="grid min-w-0 gap-5">
        <p className="text-center text-sm leading-6">
          <strong className="block wrap-anywhere">{invite.email}</strong>
          Choose a password for your admin account.
        </p>
        <NewPassword />
        <NewPassword confirm />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <FormButton variant="lime" type="submit" className="h-12 rounded-[8px]">
          {pending ? "Accepting..." : "Set password and accept"}
        </FormButton>
      </fieldset>
    </InputForm>
  );
}
