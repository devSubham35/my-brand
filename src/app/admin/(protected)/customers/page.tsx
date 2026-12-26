import { ListFilters, ListPagination } from "@/components/admin/list-controls";
import { listPage, listPageSize, listSearch } from "@/lib/admin-list";

import { PageHeader } from "@/components/common/page-header";
import { CustomersDataTable } from "@/features/admin/customers/components/customers-table";
import { requireAdminPage } from "@/server/admin/auth";
import { listCustomers } from "@/server/admin/customers";

export const metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

const methods = [
  { value: "all", label: "All methods" },
  { value: "credential", label: "Email & password" },
  { value: "google", label: "Google" },
];
const verificationOptions = [
  { value: "all", label: "All emails" },
  { value: "verified", label: "Verified" },
  { value: "unverified", label: "Unverified" },
];

export default async function CustomersPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const search = listSearch(query.q);
  const method = methods.find((item) => item.value === query.method)?.value ?? "all";
  const verification = verificationOptions.find((item) => item.value === query.verification)?.value ?? "all";
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const { rows, total } = await listCustomers(search, method, verification, page, pageSize, query.column);

  return (
    <>
      <PageHeader title="Customers" />
      <ListFilters label="Search customers" placeholder="Name, email or phone" fields={[
        { name: "method", label: "Sign-in method", iconSet: "method", options: methods.map(({ value, label }) => [value, label]) },
        { name: "verification", label: "Email status", iconSet: "verification", options: verificationOptions.map(({ value, label }) => [value, label]) },
      ]} />

      <CustomersDataTable data={rows.map(customer => ({
        id: customer.id,
        email: customer.email,
        verified: customer.verified,
        joined: customer.joined,
        phone: customer.phone,
        location: customer.location,
        recent: customer.recent,
        paid_orders: customer.paid_orders,
        spent: customer.spent,
        name: customer.name.trim() || customer.email.split("@")[0],
        signIn: customer.methods.map(id => methods.find(item => item.value === id)?.label ?? id).join(", ") || "Unavailable",
      }))} />
      <ListPagination page={page} pageSize={pageSize} total={total} />
    </>
  );
}
