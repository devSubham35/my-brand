import { redirect } from "next/navigation";

import { requireAdminPage } from "@/server/admin/auth";

export default async function NewProductPage() {
  await requireAdminPage();
  redirect("/admin/products?create=1");
}
