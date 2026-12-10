"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

const DealerSearch = ({ initial }: { initial: string }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const update = (next: string) => {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(() => {
      const query = next.trim();
      startTransition(() => {
        router.replace(
          query ? `${pathname}?q=${encodeURIComponent(query)}` : pathname,
          { scroll: false },
        );
      });
    }, 250);
  };

  return (
    <form
      className="relative w-full sm:w-72"
      onSubmit={(event) => {
        event.preventDefault();
        update(value);
      }}
    >
      <input
        name="q"
        type="search"
        value={value}
        onChange={(event) => update(event.target.value)}
        placeholder="Search city or postcode"
        aria-label="Search dealers by city or postcode"
        autoComplete="off"
        className="w-full rounded-full border border-[var(--value-box-border)] bg-white px-4 py-2.5 pr-10 text-sm outline-none"
      />
      {isPending && (
        <span
          aria-hidden
          className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent-blue)]"
        />
      )}
    </form>
  );
};

export default DealerSearch;
