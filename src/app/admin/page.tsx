import { redirect } from "next/navigation";

import { getAdminIdentity } from "@/server/admin/auth";

export default async function AdminIndexPage() {
  redirect((await getAdminIdentity()) ? "/admin/dashboard" : "/admin/login");
}
