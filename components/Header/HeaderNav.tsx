"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import type { SiteNavItem } from "@/lib/auth/siteNav";

const splitHref = (href: string) => {
  const [path, query = ""] = href.split("?");
  return { path, params: new URLSearchParams(query) };
};

export const NavPills = ({
  items,
  isActive = () => false,
}: {
  items: SiteNavItem[];
  isActive?: (item: SiteNavItem) => boolean;
}) => {
  return (
    <nav className="flex items-center gap-1 rounded-full bg-[#eef1f6] p-1 ring-1 ring-[var(--border)]">
      {items.map((item) => {
        const active = isActive(item);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center justify-center gap-1.5 text-center rounded-full px-4 py-2 text-sm font-bold transition ${
              active
                ? "bg-white text-[var(--brand-navy)]! shadow-sm"
                : "text-[var(--text-secondary)]! hover:text-[var(--brand-navy)]!"
            }`}
          >
            {item.label}
            {item.badge ? (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--brand-orange)] px-1.5 text-[11px] font-extrabold text-white">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
};

const HeaderNav = ({ items }: { items: SiteNavItem[] }) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const pathMatches = (item: SiteNavItem) => {
    const { path } = splitHref(item.href);
    return item.exact
      ? pathname === path
      : pathname === path || pathname.startsWith(`${path}/`);
  };

  const queryMatches = (item: SiteNavItem) => {
    const { params } = splitHref(item.href);
    return [...params].every(([key, value]) => searchParams.get(key) === value);
  };

  const isActive = (item: SiteNavItem) => {
    if (!pathMatches(item)) return false;
    if (item.href.includes("?")) return queryMatches(item);

    const { path } = splitHref(item.href);
    return !items.some(
      (other) =>
        other.href.startsWith(`${path}?`) && pathMatches(other) && queryMatches(other),
    );
  };

  return <NavPills items={items} isActive={isActive} />;
};

export default HeaderNav;
