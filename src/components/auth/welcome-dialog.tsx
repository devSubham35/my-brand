import { ArrowRight, Sparkle, Zap } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const packs = [
  ["pudina_masala", "-translate-x-[72%] -rotate-[16deg] scale-90"],
  ["cheese_bomb", "translate-x-[72%] rotate-[16deg] scale-90"],
  ["tangy_tomato", "-translate-y-2"],
] as const;

export function WelcomeDialog({ kind, name, onDismiss }: {
  kind: "login" | "signup";
  name?: string;
  onDismiss: () => void;
}) {
  const firstName = name?.trim().split(/\s+/)[0];
  const isNew = kind === "signup";

  return (
    <Dialog open onOpenChange={open => { if (!open) onDismiss(); }}>
      <DialogContent
        data-lenis-prevent
        className="max-h-[90dvh] w-[26rem] gap-0 overflow-x-hidden overflow-y-auto rounded-3xl border-0 bg-[#fff7e9] p-0 text-center text-primary shadow-2xl motion-reduce:animate-none sm:max-w-md"
        closeButtonClassName="grid size-10 cursor-pointer place-items-center rounded-full bg-white/90 opacity-100 hover:bg-white"
      >
        <div aria-hidden="true" className="relative grid h-[clamp(9rem,27dvh,14rem)] place-items-center overflow-hidden bg-[#ff962d] [background-image:repeating-conic-gradient(from_6deg_at_50%_85%,transparent_0deg_12deg,#ffb440_12deg_24deg)]">
          <Sparkle className="absolute top-[10%] left-[7%] size-7 fill-white text-white" />
          <Zap className="absolute right-[7%] bottom-[18%] size-7 rotate-12 fill-white" />
          {packs.map(([flavour, position]) => (
            <Image key={flavour} src={`/brand-assets/${flavour}.webp`} alt="" width={152} height={180}
              loading="eager" className={`absolute bottom-0 h-[82%] w-[32%] object-contain object-bottom drop-shadow-lg ${position}`} />
          ))}
        </div>
        <div className="p-6 sm:p-8">
          <DialogTitle className="text-[clamp(2.25rem,9vw,3rem)] leading-[1.1] uppercase [font-family:Anton,sans-serif]">
            {isNew ? "You’re in" : "Welcome back"}<span className="text-[#bb4510]">!</span>
          </DialogTitle>
          <DialogDescription className="mt-3 text-base leading-6 text-primary/80 wrap-anywhere">
            {firstName ? `Hey ${firstName}! ` : ""}
            {isNew ? "Which flavour will you try first?" : "What are you craving today?"}
          </DialogDescription>
          <DialogClose asChild>
            <Button className="mt-6 h-12 w-full rounded-[10px] text-base">
              Let’s go <ArrowRight className="size-4" />
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
