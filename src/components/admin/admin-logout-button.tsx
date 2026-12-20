"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth/client";

export function AdminLogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void authClient.signOut()
          .then(() => {
            toast.success("Signed out successfully.");
          })
          .catch(() => toast.error("Sign out could not be completed."))
          .finally(() => {
            router.replace("/admin/login");
            router.refresh();
            setPending(false);
          });
      }}
      className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-bold text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />} {pending ? "Signing out…" : "Logout"}
    </button>
  );
}
