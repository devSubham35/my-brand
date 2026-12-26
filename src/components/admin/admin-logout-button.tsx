"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { adminSignOut } from "@/app/admin/access-actions";

export function AdminLogoutButton() {
  const router = useRouter();

  return (
    <ConfirmationDialog
      title="Sign out?"
      description="You will need to sign in again to access the admin area."
      confirmLabel="Sign out"
      pendingLabel="Signing out…"
      onConfirm={async () => {
        try {
          await adminSignOut();
          toast.success("Signed out successfully.");
          router.replace("/admin/login");
          router.refresh();
        } catch {
          toast.error("Sign out could not be completed.");
        }
      }}
      trigger={<button type="button" className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-bold text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><LogOut className="size-4" />Logout</button>}
    />
  );
}
