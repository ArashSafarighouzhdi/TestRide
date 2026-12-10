import Link from "next/link";

import { dashboardThemeClass } from "@/components/DashboardTheme";
import { primaryButtonClass } from "@/components/DealerDashboard/fields";

type Section = "bookings" | "garage" | "profile";

const tabs: { key: Section; href: string; label: string }[] = [
  { key: "bookings", href: "/customer/dashboard", label: "My Bookings" },
  { key: "garage", href: "/customer/garage", label: "My Garage" },
  { key: "profile", href: "/customer/profile", label: "My Profile" },
];

const CustomerShell = ({
  active,
  firstName,
  upcoming,
  toRate,
  children,
}: {
  active: Section;
  firstName: string;
  upcoming: number;
  toRate: number;
  children: React.ReactNode;
}) => {
  const badges: Record<Section, number> = { bookings: upcoming, garage: toRate, profile: 0 };

  return (
    <div className={`${dashboardThemeClass} flex flex-1 flex-col`}>
      <main className="container-main flex-1 space-y-5 py-6">
        <section className="dt-panel flex flex-wrap items-center justify-between gap-4 px-6 py-5 text-white sm:px-8">
          <div>
            <p className="font-display text-2xl font-extrabold sm:text-3xl">
              Hi{firstName ? `, ${firstName}` : ""}!
            </p>
            <p className="mt-1 text-sm text-white/70">
              {upcoming
                ? `You have ${upcoming} upcoming test ride${upcoming === 1 ? "" : "s"}.`
                : "Ready for your next test ride?"}
            </p>
          </div>
          <Link href="/motorcycles" className={`${primaryButtonClass} px-6 py-3 text-base`}>
            Book a test ride
          </Link>
        </section>

        <nav aria-label="My account" className="grid grid-cols-3 gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-[var(--border)] lg:hidden">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={active === tab.key ? "page" : undefined}
              className={`flex items-center justify-center gap-1.5 rounded-full px-2 py-2 text-center text-xs font-bold transition sm:text-sm ${
                active === tab.key
                  ? "bg-[var(--brand-navy)] text-white"
                  : "text-[var(--heading-ink)] hover:bg-[var(--value-box-bg)]"
              }`}
            >
              {tab.label}
              {badges[tab.key] > 0 && (
                <span
                  className={`min-w-5 rounded-full px-1.5 text-[10px] leading-5 ${
                    tab.key === "garage" ? "bg-[var(--brand-orange)] text-white" : "bg-[var(--value-box-bg)] text-[var(--heading-ink)]"
                  }`}
                >
                  {badges[tab.key]}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {children}
      </main>
    </div>
  );
};

export default CustomerShell;
