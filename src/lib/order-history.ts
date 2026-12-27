export const ordersPerPage = 5;

export const pastStatuses = ["delivered", "cancelled", "expired"] as const;
export type PastStatus = typeof pastStatuses[number];
export type HistoryQuery = { page?: string | string[]; filter?: string | string[]; status?: string | string[] };

export function orderHistory(query: HistoryQuery) {
  const requested = typeof query.page === "string" ? Number(query.page) : 1;
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;
  const past = query.filter === "past";
  const status = past ? pastStatuses.find(value => value === query.status) : undefined;
  function search(target = page, pastOnly = past) {
    const params = new URLSearchParams();
    if (pastOnly) params.set("filter", "past");
    if (pastOnly && status) params.set("status", status);
    if (target > 1) params.set("page", String(target));
    return params.size ? `?${params}` : "";
  }
  return { page, past, status, search };
}
