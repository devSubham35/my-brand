"use client";

import { LogOut, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { logoutCustomer } from "@/app/(storefront)/customer-auth-actions";
import { Button } from "@/components/ui/button";

export function CustomerLogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return <Button type="button" variant="outline" className="border-white/20 text-white hover:border-accent hover:bg-white/10 hover:text-white" onClick={async () => { setPending(true); try { await logoutCustomer(); toast.success("Signed out successfully."); router.replace("/"); router.refresh(); } catch { toast.error("Sign out could not be completed."); } finally { setPending(false); } }} disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}{pending ? "Signing out…" : "Sign out"}</Button>;
}
