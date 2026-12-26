import { redirect } from "next/navigation";
import { orderHistory, type HistoryQuery } from "@/lib/order-history";

export default async function CustomerOrderPage({ params, searchParams }: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<HistoryQuery>;
}) {
  const { reference } = await params;
  const query = new URLSearchParams(orderHistory(await searchParams).search());
  query.set("order", reference);
  redirect(`/account/orders?${query}`);
}
