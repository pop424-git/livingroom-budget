import type { ReactNode } from "react";
import { Icon } from "@/components/icons";

/**
 * A page section that folds (folded by default): the heading and a one-line count stay
 * visible, the body opens on a tap. Used for the parts of the page that are
 * only needed now and then, so the budget list stays near the top.
 */
export function FoldSection({
  title,
  meta,
  defaultOpen = false,
  children,
}: {
  title: string;
  /** Short count shown under the heading, e.g. "12 รูป". */
  meta: ReactNode;
  /** Start unfolded; it can still be folded with a tap. */
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group mt-16 border-t border-line pt-8"
    >
      <summary className="flex cursor-pointer list-none items-end justify-between gap-4 select-none [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="font-serif text-xl text-ink">{title}</h2>
          <p className="mt-1 text-xs text-muted">
            {meta} —{" "}
            <span className="group-open:hidden">กดเพื่อดูรายละเอียด</span>
            <span className="hidden group-open:inline">กดเพื่อย่อ</span>
          </p>
        </div>
        <Icon
          name="chevron"
          className="mb-1 size-5 shrink-0 text-muted transition group-open:rotate-90"
        />
      </summary>
      <div className="mt-6">{children}</div>
    </details>
  );
}
