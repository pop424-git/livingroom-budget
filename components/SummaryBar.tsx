"use client";

import { useEffect, useRef, useState } from "react";
import {
  PAYERS,
  formatAmount,
  formatRange,
  grandTotal,
  itemRange,
  type Category,
  type Item,
  type Payer,
  type Range,
} from "@/lib/types";
import { PayerTag } from "@/components/Payer";
import { labelClass } from "@/components/ui";

const mid = (range: Range) => (range.min + range.max) / 2;

/**
 * The totals, drawn like the title block on a construction drawing. Once it
 * scrolls away a slim bar takes its place at the top so the total stays in
 * view while editing far down the list.
 */
export function SummaryBar({ categories }: { categories: Category[] }) {
  const total = grandTotal(categories);
  const paid = grandTotal(categories, (item) => item.is_paid);

  // One row per payer plus the sum, each split into total / paid / to pay.
  const rows: { label: React.ReactNode; key: string; figures: Figures }[] = [
    ...PAYERS.map((payer) => ({
      key: payer,
      label: <PayerTag payer={payer} />,
      figures: figures(categories, (item) => item.payer === payer),
    })),
    { key: "all", label: "รวม", figures: figures(categories, () => true) },
  ];

  const allItems = categories.flatMap((category) => category.items);

  // Same items the ค้างจ่าย figures add up, biggest first (by the top of the
  // range); unpriced items sink to the bottom. sort is stable, so ties keep
  // list order.
  const unpaidItems = allItems
    .filter((item) => !item.is_paid)
    .sort((a, b) => itemRange(b).max - itemRange(a).max);
  const unpaidGroups = PAYERS.map((payer) => ({
    payer,
    items: unpaidItems.filter((item) => item.payer === payer),
  })).filter((group) => group.items.length > 0);

  const missingPrice = allItems.filter((item) => item.amount_min === 0).length;
  const paidCount = allItems.filter((item) => item.is_paid).length;

  // Ranges have no single value, so progress is measured at their midpoints.
  const paidShare = mid(total) > 0 ? Math.min(1, mid(paid) / mid(total)) : 0;

  const blockRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const block = blockRef.current;
    if (!block) return;
    const observer = new IntersectionObserver(([entry]) =>
      setCompact(!entry.isIntersecting)
    );
    observer.observe(block);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        aria-hidden={!compact}
        className={`fixed inset-x-0 top-0 z-20 border-b border-line bg-paper bg-[url(/washi.svg)] transition duration-200 ${
          compact
            ? "translate-y-0 shadow-[0_6px_16px_-12px_rgb(42_38_34/0.4)]"
            : "pointer-events-none -translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-baseline justify-between gap-4 px-4 py-2.5 sm:px-6">
          <span className={labelClass}>ยอดรวมทั้งหมด</span>
          <span className="tnum font-serif text-lg text-ink">
            {formatRange(total)}
            <span className="ml-1 font-sans text-xs text-muted">บาท</span>
          </span>
        </div>
        <ProgressLine share={paidShare} className="h-0.5" />
      </div>

      <div ref={blockRef} className="border border-ink/80 bg-surface">
        <div className="px-4 pt-4 pb-5 sm:px-6 sm:pt-5">
          <p className={labelClass}>ยอดรวมทั้งหมด · บาท</p>
          <p className="tnum mt-2 font-serif text-[2.3rem] leading-[1.15] text-ink sm:text-5xl">
            <RangeText range={total} />
          </p>
          {missingPrice > 0 && (
            <p className="mt-3 flex items-center gap-2 text-xs text-clay">
              <span className="size-1.5 rounded-full bg-clay" aria-hidden />
              ยังไม่ใส่ราคา {missingPrice} รายการ — ยอดจริงจะสูงกว่านี้
            </p>
          )}
        </div>

        <div className="border-t border-ink/80 px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>
              จ่ายไปแล้ว{" "}
              <span className="tnum font-semibold text-moss">
                {Math.round(paidShare * 100)}%
              </span>
            </span>
            <span className="tnum">
              {paidCount}/{allItems.length} รายการ
            </span>
          </div>
          <ProgressLine share={paidShare} className="mt-2 h-1.5" />
        </div>

        <table className="w-full border-t border-ink/80 text-right">
          {/* Paid green, still to pay red, as before; the sum row is ruled
              off like the total line on a bill. */}
          <thead>
            <tr className={labelClass}>
              <th scope="col" className="w-14 py-2 pl-4 text-left font-normal sm:w-20 sm:pl-6">
                <span className="sr-only">ใครจ่าย</span>
              </th>
              <th scope="col" className="px-2 py-2 font-normal">ยอดรวม</th>
              <th scope="col" className="px-2 py-2 font-normal">จ่ายแล้ว</th>
              <th scope="col" className="py-2 pr-4 pl-2 font-normal sm:pr-6">ค้างจ่าย</th>
            </tr>
          </thead>
          <tbody className="tnum">
            {rows.map(({ key, label, figures }) => {
              const sum = key === "all";
              return (
                <tr
                  key={key}
                  className={sum ? "border-t border-ink/80" : "border-t border-line-soft"}
                >
                  <th
                    scope="row"
                    className={`py-2.5 pl-4 text-left text-xs font-normal sm:pl-6 ${
                      sum ? "text-ink" : ""
                    }`}
                  >
                    {label}
                  </th>
                  <FigureCell range={figures.total} sum={sum} tone="text-ink" />
                  <FigureCell range={figures.paid} sum={sum} tone="text-moss" />
                  <FigureCell
                    range={figures.unpaid}
                    sum={sum}
                    tone="text-red-700"
                    className="pr-4 sm:pr-6"
                  />
                </tr>
              );
            })}
          </tbody>
        </table>

        {unpaidGroups.length > 0 && (
          <div className="grid gap-x-8 gap-y-4 border-t border-line px-4 py-3 sm:grid-cols-2 sm:px-6">
            {unpaidGroups.map(({ payer, items }) => (
              <div key={payer}>
                <p className={`flex items-center gap-2 ${labelClass}`}>
                  ค้างจ่าย <PayerTag payer={payer} /> · {items.length} รายการ
                </p>
                <ul className="mt-2">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-baseline gap-2 py-0.5 text-xs leading-5"
                    >
                      <span className="text-muted" aria-hidden>
                        -
                      </span>
                      <span className="min-w-0 flex-1 text-ink">{item.name}</span>
                      <span className="tnum shrink-0 text-muted">
                        {formatRange(itemRange(item))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/** A range on two lines when it has to wrap, breaking after the dash. */
function RangeText({ range }: { range: Range }) {
  if (range.min === range.max || range.min === 0) {
    return <>{formatRange(range)}</>;
  }
  return (
    <>
      <span className="whitespace-nowrap">{formatAmount(range.min)}–</span>
      <wbr />
      <span className="whitespace-nowrap">{formatAmount(range.max)}</span>
    </>
  );
}

type Figures = { total: Range; paid: Range; unpaid: Range };

function figures(categories: Category[], match: (item: Item) => boolean): Figures {
  return {
    total: grandTotal(categories, match),
    paid: grandTotal(categories, (item) => match(item) && item.is_paid),
    unpaid: grandTotal(categories, (item) => match(item) && !item.is_paid),
  };
}

function FigureCell({
  range,
  sum,
  tone,
  className = "px-2",
}: {
  range: Range;
  sum: boolean;
  tone: string;
  className?: string;
}) {
  return (
    <td
      className={`py-2.5 align-baseline ${
        sum ? "text-base font-semibold sm:text-xl" : "text-sm sm:text-base"
      } ${tone} ${className}`}
    >
      <RangeText range={range} />
    </td>
  );
}

function ProgressLine({
  share,
  className,
}: {
  share: number;
  className: string;
}) {
  return (
    <div className={`overflow-hidden bg-line-soft ${className}`}>
      <div
        className="h-full bg-moss transition-[width] duration-500"
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}
