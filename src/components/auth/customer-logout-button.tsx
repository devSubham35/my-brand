"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { logoutCustomer } from "@/app/(storefront)/customer-auth-actions";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { Button } from "@/components/ui/button";

export function CustomerLogoutButton({ onLogout }: { onLogout?: () => void }) {
  const router = useRouter();

  return (
    <ConfirmationDialog
      title="Sign out?"
      description="You will need to sign in again to view your account."
      confirmLabel="Sign out"
      pendingLabel="Signing out…"
      onConfirm={async () => {
        try {
          await logoutCustomer();
          onLogout?.();
          toast.success("Signed out successfully.");
          router.replace("/");
          router.refresh();
        } catch {
          toast.error("Sign out could not be completed.");
        }
      }}
      trigger={<Button type="button" variant="outline" className="border-white/20 text-white hover:border-accent hover:bg-white/10 hover:text-white"><LogOut className="size-4" />Sign out</Button>}
    />
  );
}
