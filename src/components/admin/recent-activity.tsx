import { CreditCard, RotateCcw, ShoppingBag } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { OrderStatus } from "@/components/account/order-status";
import type { getDashboard } from "@/server/admin/service";

type Activity = Awaited<ReturnType<typeof getDashboard>>["activity"];
const kinds = {
  order: { label: "Order", icon: ShoppingBag, tone: "bg-sky-50 text-sky-800" },
  payment: { label: "Payment", icon: CreditCard, tone: "bg-emerald-50 text-emerald-800" },
  refund: { label: "Refund", icon: RotateCcw, tone: "bg-violet-50 text-violet-800" },
};
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata", hour12: true });

function describeActivity(item: Activity[number]) {
  const name = item.customer_name.trim() || "A customer";
  const amount = formatPrice(item.amount_paise);
  if (item.kind === "order") {
    return item.products ? `${name} ordered ${item.products} for ${amount}.` : `${name} placed an order for ${amount}.`;
  }
  if (item.kind === "refund") {
    if (item.detail === "processed") return `A refund of ${amount} was processed for ${name}.`;
    if (item.detail === "failed") return `A refund of ${amount} for ${name} failed.`;
    return `A refund of ${amount} is pending for ${name}.`;
  }
  if (item.detail === "failed") return `${name}’s payment of ${amount} failed.`;
  if (item.detail === "pending") return `${name}’s payment of ${amount} is pending.`;
  return `${name} paid ${amount}.`;
}

export function RecentActivity({ items }: { items: Activity }) {
  const days = new Map<string, Activity>();
  for (const item of items) {
    const day = date.format(item.happened_at);
    const group = days.get(day);
    if (group) group.push(item);
    else days.set(day, [item]);
  }

  return (
    <section aria-labelledby="activity-title" className="mt-6 overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 id="activity-title" className="font-semibold text-primary">Recent activity</h2>
        <span className="text-xs text-muted-foreground">India Standard Time</span>
      </header>
      {Array.from(days, ([day, events]) => (
        <div key={day}>
          <h3 className="border-y border-border/70 bg-background/70 px-5 py-2 text-xs font-semibold text-muted-foreground">{day}</h3>
          <ul className="divide-y divide-border/60">
            {events.map((item) => {
              const { label, icon: Icon, tone } = kinds[item.kind];
              return (
                <li key={`${item.kind}-${item.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[7rem_minmax(0,1fr)_9rem_5rem]">
                  <span className="flex items-center gap-2 text-sm font-medium text-primary">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-lg ${tone}`}><Icon aria-hidden className="size-3.5" /></span>
                    {label}
                  </span>
                  <div className="col-start-1 row-start-2 min-w-0 sm:col-start-auto sm:row-start-auto">
                    <p className="wrap-anywhere text-sm text-primary">{describeActivity(item)}</p>
                    <p className="mt-0.5 break-all font-mono text-xs text-muted-foreground">{item.title}</p>
                  </div>
                  <span className="col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto sm:justify-self-start"><OrderStatus value={item.detail} /></span>
                  <time className="justify-self-end whitespace-nowrap text-xs text-muted-foreground tabular-nums"
                    dateTime={item.happened_at.toISOString()}>{time.format(item.happened_at)}</time>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {!items.length && <p className="border-t border-border p-5 text-sm text-muted-foreground">No recent activity yet.</p>}
    </section>
  );
}
