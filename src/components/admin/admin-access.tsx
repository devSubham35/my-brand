"use client";

import { ArrowRight, Check, Copy, Link2, LoaderCircle, Pencil, ShieldCheck, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { updateAdminAccess, updateMyAdminName } from "@/app/admin/access-actions";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { useCopyFeedback } from "@/components/common/copyable-text";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";

type Props = { admins: { id: string; name: string | null; email: string; pending: boolean; invited: boolean; expired: boolean }[]; currentId: string; otp: boolean };

function EditMyName({ name }: { name: string | null }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(name ?? "");
  const [saving, setSaving] = useState(false);
  const value = draft.trim();
  const disabled = saving || !value || value === name;

  return (
    <Dialog open={open} onOpenChange={next => {
      if (saving) return;
      if (next) setDraft(name ?? "");
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 whitespace-nowrap border px-2.5 text-xs font-medium hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 active:translate-y-0">
          <Pencil className="size-3.5" aria-hidden />Edit name
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-white sm:max-w-md" showCloseButton={!saving}>
        <DialogTitle>Edit your name</DialogTitle>
        <DialogDescription>This name appears in Admin access and your sidebar.</DialogDescription>
        <form className="grid gap-5" onSubmit={async event => {
          event.preventDefault();
          if (disabled) return;
          setSaving(true);
          try {
            const error = await updateMyAdminName(value);
            if (error) return void toast.error(error);
            setOpen(false);
            toast.success("Your name has been updated.");
          } catch {
            toast.error("Could not save your name. Please try again.");
          } finally {
            setSaving(false);
          }
        }}>
          <div className="grid gap-2">
            <Label htmlFor="admin-display-name">Display name</Label>
            <Input id="admin-display-name" autoComplete="name" placeholder="Enter your name" maxLength={80}
              required disabled={saving} value={draft} onChange={event => setDraft(event.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="lime" disabled={disabled}>{saving ? "Saving…" : "Save name"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

async function change(address: string, action: "invite" | "resend" | "remove") {
  try {
    const error = await updateAdminAccess(address, action);
    if (error) {
      toast.error(error);
      return false;
    }
    toast.success(action === "remove" ? "Access removed." : "Invitation sent.");
    return true;
  } catch {
    toast.error("Could not update access. Please try again.");
    return false;
  }
}

function ResendInvitation({ email }: { email: string }) {
  const [sending, setSending] = useState(false);
  return (
    <Button size="sm" variant="outline" className="rounded-lg" disabled={sending} onClick={async () => {
      setSending(true);
      await change(email, "resend");
      setSending(false);
    }}>{sending ? "Sending..." : "Send again"}</Button>
  );
}

function AddAdmin() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [review, setReview] = useState(false);
  const [pending, setPending] = useState(false);

  function toggle(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (next) {
      setEmail("");
      setReview(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger asChild>
        <Button variant="lime" className="w-full rounded-[8px] px-4 sm:w-auto"><UserPlus />Add admin</Button>
      </DialogTrigger>
      <DialogContent className="gap-3 bg-white sm:max-w-md" showCloseButton={!pending}>
        <DialogTitle className="pr-6 text-xl font-black">{review ? "Invite this administrator?" : "Add administrator"}</DialogTitle>
        <DialogDescription className="leading-6">
          {review ? <><strong className="wrap-anywhere text-primary">{email.trim()}</strong> will be able to manage the entire store and grant access to others.</>
            : "Admins can manage orders, payments, settings and other admins. Use a trusted, private email address."}
        </DialogDescription>
        <form onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          if (!review) return setReview(true);
          setPending(true);
          if (await change(email.trim(), "invite")) setOpen(false);
          else setReview(false);
          setPending(false);
        }}>
          {!review && (
            <div className="grid gap-2 pt-2">
              <Label htmlFor="grant-email" className="font-bold">Email address</Label>
              <Input id="grant-email" type="email" required autoComplete="off" maxLength={254} placeholder="Enter email address"
                className="h-11 rounded-lg" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
          )}
          <DialogFooter className="mt-6">
            <Button type="button" disabled={pending} variant="outline" onClick={() => review ? setReview(false) : toggle(false)}>
              {review ? "Edit email" : "Cancel"}
            </Button>
            <Button type="submit" disabled={pending || !email.trim()} variant="lime">
              {pending && <LoaderCircle className="animate-spin" />}
              {pending ? "Sending..." : review ? "Send invitation" : "Review invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminAccess({ admins, currentId, otp }: Props) {
  const { copy, message, copied } = useCopyFeedback();
  return (
    <div className="admin-table-layout grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="admin-table-panel flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-primary/5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <Users className="size-5" />Administrators
            <span className="rounded-lg bg-secondary px-2 py-1 text-xs font-bold">{admins.length}</span>
          </h2>
          <AddAdmin />
        </div>
        <Table className="border-t">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Administrator</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-6 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {admins.map((admin) => (
              <TableRow key={admin.id}>
                <TableCell className="py-4 pl-6">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-black text-white uppercase">
                      {Array.from(admin.name || admin.email)[0]}
                    </span>
                    <div className="min-w-0 whitespace-normal wrap-anywhere">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-bold">{admin.name || admin.email}</span>
                        {admin.id === currentId && <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-bold">You</span>}
                      </div>
                      {admin.name && <p className="text-xs text-muted-foreground">{admin.email}</p>}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className={`inline-flex min-w-16 justify-center rounded-md border px-2 py-1 align-middle text-xs font-bold ${admin.expired
                    ? "border-red-200 bg-red-50 text-red-800"
                    : admin.invited || admin.pending
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
                    {admin.expired ? "Invitation expired" : admin.invited ? "Invitation pending" : admin.pending ? "Password setup required" : "Active"}
                  </span>
                </TableCell>
                <TableCell className="pr-6 text-right">
                  {admin.id === currentId ? <EditMyName name={admin.name} /> : (
                    <div className="flex justify-end gap-2">
                      {admin.invited && <ResendInvitation email={admin.email} />}
                      <ConfirmationDialog destructive title={admin.invited ? "Revoke invitation?" : "Remove admin access?"}
                        description={admin.invited ? "The invitation link will stop working immediately." : `${admin.email} will lose access immediately.`}
                        confirmLabel={admin.invited ? "Revoke invitation" : "Remove access"} onConfirm={async () => { await change(admin.email, "remove"); }}
                        trigger={<Button variant="outline" size="sm" className="rounded-lg text-destructive">{admin.invited ? "Revoke" : "Remove"}</Button>} />
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-secondary/30 px-4 py-4 text-sm sm:px-6">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-5" />Two-step verification
            <span className={`rounded-full px-2 py-1 text-xs font-bold ${otp ? "bg-emerald-100 text-emerald-900" : "bg-secondary text-muted-foreground"}`}>{otp ? "On" : "Off"}</span>
          </div>
          <Link href="/admin/settings" className="flex items-center gap-2 font-bold hover:underline">Sign-in settings <ArrowRight className="size-4" /></Link>
        </div>
      </section>
      <aside className="min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-primary/5 sm:p-6">
        <h2 className="text-lg font-black">First sign-in</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          New admins receive a private invitation by email. They have 24 hours to set their admin password.
          {" "}They can then sign in directly below. No storefront account is created.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border bg-secondary/25 p-1.5 pl-3">
          <Link className="inline-flex items-center gap-2 text-sm font-medium hover:underline" href="/admin/login">
            <Link2 className="hidden size-4 text-muted-foreground min-[360px]:block" aria-hidden />
            /admin/login
          </Link>
          <Button
            type="button" variant="outline" size="sm"
            className="h-8 w-26 shrink-0 gap-1.5 whitespace-nowrap border bg-white px-2 text-xs font-semibold shadow-xs transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 active:translate-y-0"
            onClick={() => copy(new URL("/admin/login", window.location.origin).href)}
          >
            {copied ? <Check strokeWidth={3} className="size-4 rounded-full bg-green-700 p-0.5 text-white" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            <span aria-live="polite">{message || "Copy link"}</span>
          </Button>
        </div>
      </aside>
    </div>
  );
}
