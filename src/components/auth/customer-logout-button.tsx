"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth/client";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { Button } from "@/components/ui/button";

export function CustomerLogoutButton({ onLogout }: { onLogout?: () => void }) {
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  return (
    <div>
      <ConfirmationDialog
        title="Sign out?"
        description="You will need to sign in again to view your account."
        confirmLabel="Sign out"
        pendingLabel="Signing out…"
        onConfirm={async () => {
          try {
            setFailed(false);
            const { error } = await authClient.signOut();
            if (error) {
              setFailed(true);
              return;
            }
            onLogout?.();
            router.replace("/");
            router.refresh();
          } catch {
            setFailed(true);
          }
        }}
        trigger={<Button type="button" variant="outline" className="border-white/20 text-white hover:border-accent hover:bg-white/10 hover:text-white"><LogOut className="size-4" />Sign out</Button>}
      />
      {failed && <p role="alert" className="mt-2 text-sm">Sign out could not be completed.</p>}
    </div>
  );
}
