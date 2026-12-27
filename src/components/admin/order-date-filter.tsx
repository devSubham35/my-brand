"use client";

import { format, parseISO, subDays } from "date-fns";
import { CalendarDays, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function describe(range?: DateRange) {
  if (!range?.from) return "All dates";
  const start = format(range.from, "dd MMM yyyy");
  return !range.to || range.to.getTime() === range.from.getTime()
    ? start
    : `${start} – ${format(range.to, "dd MMM yyyy")}`;
}

export function OrderDateFilter({ from, to, onChange }: {
  from?: string;
  to?: string;
  onChange: (from: string, to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>();
  const [month, setMonth] = useState<Date>();
  const applied = from && to ? { from: parseISO(from), to: parseISO(to) } : undefined;
  const today = parseISO(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date()));

  function apply(range?: DateRange) {
    setOpen(false);
    if (!range?.from) return onChange("", "");
    onChange(format(range.from, "yyyy-MM-dd"), format(range.to ?? range.from, "yyyy-MM-dd"));
  }

  return (
    <div className="grid w-full gap-2 sm:w-72">
      <Label htmlFor="order-date-range">Order date</Label>
      <Popover open={open} onOpenChange={next => {
        setOpen(next);
        if (next) {
          setDraft(applied);
          setMonth(applied?.from ?? today);
        }
      }}>
        <PopoverTrigger asChild>
          <Button id="order-date-range" type="button" variant="outline"
            className="w-full justify-start border border-input px-3 font-medium shadow-xs">
            <CalendarDays className="size-4 shrink-0" />
            <span className="truncate">{describe(applied)}</span>
            <ChevronsUpDown className="ml-auto size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" collisionPadding={8} aria-label="Filter by order date"
          className="max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl bg-white p-3 shadow-lg">
          <div className="flex justify-between gap-1">
            {[1, 7, 30].map(days => (
              <Button key={days} type="button" variant="outline" className="h-8 border px-2 text-xs"
                onClick={() => {
                  setMonth(today);
                  setDraft({ from: subDays(today, days - 1), to: today });
                }}>
                {days === 1 ? "Today" : `Last ${days} days`}
              </Button>
            ))}
          </div>
          <Calendar mode="range" resetOnSelect month={month} onMonthChange={setMonth}
            today={today} selected={draft} onSelect={setDraft} disabled={{ after: today }}
            className="mx-auto px-0 [--cell-size:2.25rem] [--accent:#ffebce]" />
          <p aria-live="polite" className="pb-3 text-center text-xs font-medium">
            {draft?.from ? describe(draft) : "Select a day or date range"} (IST)
          </p>
          <div className="flex justify-between border-t pt-3">
            <Button type="button" variant="ghost" size="sm" className="h-9" onClick={() => apply()}>Clear</Button>
            <Button type="button" size="sm" className="h-9" disabled={!draft?.from} onClick={() => apply(draft)}>Apply</Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
