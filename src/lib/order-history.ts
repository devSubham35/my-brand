export const ordersPerPage = 5;

export type HistoryQuery = { page?: string | string[]; filter?: string | string[] };

export function orderHistory(query: HistoryQuery) {
  const requested = typeof query.page === "string" ? Number(query.page) : 1;
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;
  const past = query.filter === "past";
  function search(target = page, pastOnly = past) {
    const params = new URLSearchParams();
    if (pastOnly) params.set("filter", "past");
    if (target > 1) params.set("page", String(target));
    return params.size ? `?${params}` : "";
  }
  return { page, past, search };
}
