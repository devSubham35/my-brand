import { redirect } from "next/navigation";

import { requireAdminPage } from "@/server/admin/auth";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  redirect(`/admin/products?edit=${encodeURIComponent((await params).id)}`);
}
