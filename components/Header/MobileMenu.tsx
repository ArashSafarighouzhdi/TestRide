"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { SiteNavItem } from "@/lib/auth/siteNav";

const MobileMenu = ({
  items,
  hiddenFrom,
  children,
}: {
  items: SiteNavItem[];
  hiddenFrom: "sm" | "lg";
  children: React.ReactNode;
}) => {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <div className={hiddenFrom === "sm" ? "sm:hidden" : "lg:hidden"}>
      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="grid h-11 w-11 place-items-center rounded-full bg-white text-[var(--brand-navy)] shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--brand-navy)]"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      </button>

      {open && (
        <div
          id="mobile-menu"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a, button:not([type="submit"])')) setOpenOn(null);
          }}
          className="absolute inset-x-0 top-full border-b border-[var(--border)] bg-white px-4 pb-5 pt-3 shadow-[0_20px_40px_-20px_rgba(15,23,41,0.35)]"
        >
          {items.length > 0 && (
            <nav className="grid gap-1">
              {items.map((item) => {
                const path = item.href.split("?")[0];
                const active = item.href.includes("?")
                  ? false
                  : item.exact
                    ? pathname === path
                    : pathname === path || pathname.startsWith(`${path}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-2xl px-4 py-3 text-base font-bold transition ${
                      active
                        ? "bg-[#eef1f6] text-[var(--brand-navy)]!"
                        : "text-[var(--text-secondary)]! hover:bg-[#f5f6fa]"
                    }`}
                  >
                    {item.label}
                    {item.badge ? (
                      <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[var(--brand-orange)] px-2 text-xs font-extrabold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className={`grid gap-2 ${items.length > 0 ? "mt-4 border-t border-[var(--border)] pt-4" : ""}`}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileMenu;
