"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";

export type Shot = {
  image: StaticImageData;
  alt: string;
  caption: string;
};

/** Thumbnails one per row, opening into a lightbox that pages through them. */
export function Gallery({ shots }: { shots: Shot[] }) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = useCallback((index: number) => {
    setOpenAt(index);
    dialogRef.current?.showModal();
  }, []);

  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  const step = useCallback((delta: number) => {
    setOpenAt((current) =>
      current === null
        ? current
        : (current + delta + shots.length) % shots.length
    );
  }, []);

  // Arrow keys page through; Escape is handled by <dialog> itself.
  useEffect(() => {
    if (openAt === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openAt, step]);

  const current = openAt === null ? null : shots[openAt];

  return (
    <>
      {/* One shot per row at full width, each at its own proportions, so
          nothing is cropped or shrunk to fit beside another. */}
      <div className="space-y-4 sm:space-y-5">
        {shots.map((shot, index) => (
          <Thumb
            key={shot.image.src}
            shot={shot}
            onOpen={() => open(index)}
          />
        ))}
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setOpenAt(null)}
        onClick={(event) => {
          // Clicks land on the dialog itself only when they hit the backdrop.
          if (event.target === dialogRef.current) close();
        }}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-ink/90"
      >
        {current && (
          <div
            onClick={close}
            className="flex h-dvh w-dvw flex-col items-center justify-center gap-3 p-4 sm:p-8"
          >
            {/* The image is sized to the picture itself rather than filling
                the frame, so the bands beside a tall plan or above a wide
                render are the frame, not the image — a tap there closes.
                Its width/height attributes still reserve the box before it
                loads, so nothing shifts. */}
            <div className="flex min-h-0 w-full flex-1 items-center justify-center">
              <Image
                src={current.image}
                alt={current.alt}
                sizes="100vw"
                loading="eager"
                // Only the picture itself swallows the click.
                onClick={(event) => event.stopPropagation()}
                className="h-auto max-h-full w-auto max-w-full"
              />
            </div>

            <div
              className="flex w-full max-w-2xl shrink-0 items-center justify-between gap-3 rounded-lg bg-surface/95 px-3 py-2"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="รูปก่อนหน้า"
                className="rounded-md px-3 py-1.5 text-lg text-muted transition hover:bg-line-soft hover:text-ink"
              >
                ‹
              </button>

              <p className="min-w-0 flex-1 text-center text-xs leading-5 text-muted">
                <span className="tnum font-mono">
                  {openAt! + 1}/{shots.length}
                </span>
                <span className="hidden sm:inline"> · {current.caption}</span>
              </p>

              <button
                type="button"
                onClick={() => step(1)}
                aria-label="รูปถัดไป"
                className="rounded-md px-3 py-1.5 text-lg text-muted transition hover:bg-line-soft hover:text-ink"
              >
                ›
              </button>

              <button
                type="button"
                onClick={close}
                aria-label="ปิด"
                className="rounded-md px-3 py-1.5 text-sm text-muted transition hover:bg-line-soft hover:text-ink"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function Thumb({ shot, onOpen }: { shot: Shot; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`ดูรูปใหญ่ — ${shot.caption}`}
      // A plain white photo frame: the mat sets the warm renders off the page,
      // and the caption sits on the bottom of the mat like a gallery label.
      className="group block w-full cursor-zoom-in rounded-[3px] border border-line bg-surface p-2.5 text-left shadow-[0_1px_2px_rgb(42_38_34/0.05),0_12px_28px_-20px_rgb(42_38_34/0.35)] transition hover:shadow-[0_1px_2px_rgb(42_38_34/0.06),0_16px_32px_-18px_rgb(42_38_34/0.45)] sm:p-3.5"
    >
      {/* The thin line is the bevel where the mat is cut around the picture. */}
      <div className="overflow-hidden border border-ink/10">
        <Image
          src={shot.image}
          alt={shot.alt}
          className="h-auto w-full transition duration-300 group-hover:scale-[1.03]"
          sizes="(min-width: 768px) 768px, 100vw"
        />
      </div>
      <p className="mt-2.5 text-xs leading-5 text-muted transition group-hover:text-ink sm:mt-3">
        {shot.caption}
      </p>
    </button>
  );
}
