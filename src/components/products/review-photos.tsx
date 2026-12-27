"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function ReviewPhotos({ id, count, compact = false, expanded = false }: {
  id: string; count: number; compact?: boolean; expanded?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!count) return null;
  const photoUrl = (index: number) => `/api/review-photos/${id}?index=${index + 1}`;
  const step = (delta: number) => setSelected(index => index === null ? null : (index + delta + count) % count);
  return (
    <div className={expanded ? "grid grid-cols-3 gap-2" : compact ? "flex flex-wrap gap-2" : "my-4 flex flex-wrap gap-2"}>
      {Array.from({ length: count }, (_, index) => {
        const url = photoUrl(index);
        return (
          <button key={url} type="button" aria-haspopup="dialog"
            className="cursor-zoom-in rounded-md hover:ring-2 hover:ring-orange-400"
            onClick={event => {
              trigger.current = event.currentTarget;
              setSelected(index);
            }}>
            <Image unoptimized src={url} width={80} height={80} className={`${expanded ? "aspect-square h-auto w-full" : compact ? "size-14" : "size-20"} rounded-md object-cover`}
              alt={`Open review photo ${index + 1} of ${count}`} />
          </button>
        );
      })}
      <Dialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}>
        <DialogContent
          aria-describedby={undefined}
          className="w-max gap-0 overflow-hidden rounded-xl border-0 bg-[#211813] p-0 text-white sm:max-w-[min(90vw,60rem)]"
          closeButtonClassName="top-2 right-2 grid size-10 place-items-center rounded-md bg-white/10 opacity-100 hover:bg-white/20"
          onCloseAutoFocus={event => {
            event.preventDefault();
            trigger.current?.focus();
          }}
          onKeyDown={event => {
            if (event.key === "ArrowLeft") step(-1);
            if (event.key === "ArrowRight") step(1);
          }}>
          <DialogTitle className="flex h-14 items-center px-4 text-sm font-bold">Review photo</DialogTitle>
          {selected !== null && <>
            <Image unoptimized loading="eager" src={photoUrl(selected)} alt={`Review photo ${selected + 1} of ${count}`}
              width={960} height={960} className="h-auto max-h-[calc(90dvh-7rem)] w-auto max-w-full justify-self-center object-contain" />
            {count > 1 && (
              <div className="flex h-14 items-center justify-center gap-4">
                <button type="button" aria-label="Previous photo" onClick={() => step(-1)}
                  className="grid size-10 place-items-center rounded-md hover:bg-white/15"><ChevronLeft size={20} /></button>
                <span aria-live="polite" className="text-sm font-bold tabular-nums">{selected + 1} / {count}</span>
                <button type="button" aria-label="Next photo" onClick={() => step(1)}
                  className="grid size-10 place-items-center rounded-md hover:bg-white/15"><ChevronRight size={20} /></button>
              </div>
            )}
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
