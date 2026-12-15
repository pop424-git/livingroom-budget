"use client";

import { useFormStatus } from "react-dom";
import { PAYERS, type Payer } from "@/lib/types";

/** One colour per person, used for the tag, the switch and the summary. */
export const payerTone: Record<Payer, string> = {
  PAM: "bg-wood-soft text-wood",
  POP: "bg-sky-50 text-sky-800",
};

export function PayerTag({ payer }: { payer: Payer }) {
  return (
    <span
      className={`rounded-sm px-1.5 font-mono text-[0.7rem] leading-5 tracking-wide ${payerTone[payer]}`}
    >
      {payer}
    </span>
  );
}

/**
 * PAM | POP, side by side, the current one filled in. Put it inside a form
 * that already carries the id; each half submits its own payer.
 */
export function PayerSwitch({ payer, title }: { payer: Payer; title: string }) {
  const { pending } = useFormStatus();
  return (
    <span
      role="group"
      aria-label={title}
      title={title}
      className="inline-flex overflow-hidden rounded-md border border-line"
    >
      {PAYERS.map((option) => {
        const current = option === payer;
        return (
          <button
            key={option}
            type="submit"
            name="payer"
            value={option}
            disabled={pending || current}
            aria-pressed={current}
            className={`min-h-9 min-w-11 px-2.5 font-mono text-xs tracking-wide transition ${
              current
                ? payerTone[option]
                : "text-muted hover:bg-line-soft hover:text-ink disabled:opacity-40"
            }`}
          >
            {option}
          </button>
        );
      })}
    </span>
  );
}
