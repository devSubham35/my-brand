"use client";

import { useRef } from "react";

import { Input } from "@/components/ui/input";

type Props = {
  digits: string[];
  onChange: (digits: string[]) => void;
  invalid?: boolean;
  autoFocus?: boolean;
};

export function AdminOtpInputs({ digits, onChange, invalid, autoFocus }: Props) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function enterDigits(index: number, value: string) {
    const numbers = value.replace(/\D/g, "").slice(0, 6);
    if (value && !numbers) return;
    const next = [...digits];
    const first = numbers.length === 6 ? 0 : index;
    if (!numbers) next[index] = "";
    else next.splice(first, numbers.length, ...numbers);
    onChange(next.slice(0, 6));
    inputs.current[Math.min(first + numbers.length, 5)]?.select();
  }

  return (
    <div role="group" aria-labelledby="otp-label" className="grid grid-cols-6 gap-1.5 sm:gap-2">
      {digits.map((digit, index) => (
        <Input key={index} id={`otp-${index}`} ref={(input) => { inputs.current[index] = input; }}
          aria-label={`Digit ${index + 1} of 6`} aria-invalid={invalid}
          autoFocus={autoFocus && index === 0} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"}
          required pattern="[0-9]" value={digit}
          className="h-12 min-w-0 rounded-[9px] bg-white px-0 text-center text-xl font-bold tabular-nums focus-visible:ring-2 focus-visible:ring-ring/25 md:h-14 md:text-2xl dark:bg-white"
          onFocus={(event) => event.target.select()}
          onChange={(event) => enterDigits(index, event.target.value)}
          onPaste={(event) => {
            event.preventDefault();
            enterDigits(index, event.clipboardData.getData("text"));
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !digit && index > 0) {
              event.preventDefault();
              enterDigits(index - 1, "");
            } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              inputs.current[index + (event.key === "ArrowLeft" ? -1 : 1)]?.select();
            }
          }}
        />
      ))}
    </div>
  );
}
