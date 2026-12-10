"use client";

import { useEffect, useState } from "react";

const DealerPhotos = ({ name, photos }: { name: string; photos: string[] }) => {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowRight") setOpen((index) => ((index ?? 0) + 1) % photos.length);
      if (event.key === "ArrowLeft") setOpen((index) => ((index ?? 0) - 1 + photos.length) % photos.length);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  if (photos.length === 0) return null;

  const shown = photos.slice(0, 4);
  const more = photos.length - shown.length;

  return (
    <>
      <div className="mt-4 grid grid-cols-4 gap-1.5">
        {shown.map((url, index) => (
          <button
            key={url}
            type="button"
            onClick={() => setOpen(index)}
            className="relative overflow-hidden rounded-xl ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)]"
            aria-label={`Show photo ${index + 1} of ${name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
            {index === shown.length - 1 && more > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white">
                +{more}
              </span>
            )}
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photos of ${name}`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setOpen(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[open]}
            alt={`${name}, photo ${open + 1}`}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain"
            onClick={(event) => event.stopPropagation()}
          />

          <button
            type="button"
            onClick={() => setOpen(null)}
            className="absolute right-4 top-4 rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-[var(--heading-ink)]"
          >
            Close
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(event) => {
                  event.stopPropagation();
                  setOpen((open - 1 + photos.length) % photos.length);
                }}
                className="absolute left-4 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/95 text-xl font-bold text-[var(--heading-ink)]"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(event) => {
                  event.stopPropagation();
                  setOpen((open + 1) % photos.length);
                }}
                className="absolute right-4 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/95 text-xl font-bold text-[var(--heading-ink)]"
              >
                ›
              </button>
              <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm font-semibold text-white/80">
                {open + 1} / {photos.length}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default DealerPhotos;
