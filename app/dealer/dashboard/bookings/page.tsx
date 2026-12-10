import Link from "next/link";

import { loadDealerBookings, type DealerBookingRow } from "@/lib/dealer/bookings";
import BookingItem from "@/components/DealerDashboard/BookingItem";
import BookingDayAction from "@/components/DealerDashboard/BookingDayAction";
import PageHeader from "@/components/DealerDashboard/PageHeader";
import { primaryButtonClass } from "@/components/DealerDashboard/fields";
import { stockholmToday } from "@/lib/dealer/schedule";
import { getDealerContext } from "@/lib/dealer/context";
import { isSinceLastLogin, previousLoginAt } from "@/lib/dealer/lastLogin";

type SearchParams = Promise<{ tab?: string | string[]; q?: string | string[] }>;

const TABS = [
  { key: "today", label: "Today" },
  { key: "requests", label: "Requests" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
  { key: "all", label: "All" },
  { key: "new", label: "Since last login" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const stockholmDay = (value: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date(value));

const inTab = (
  booking: DealerBookingRow,
  tab: TabKey,
  now: number,
  today: string,
  previousLogin: string | null,
) => {
  const ended = new Date(booking.endsAt).getTime() < now;

  switch (tab) {
    case "today":
      return (
        (booking.status === "confirmed" || booking.status === "completed") &&
        stockholmDay(booking.startsAt) === today
      );
    case "requests":
      return booking.status === "pending_dealer_confirmation";
    case "upcoming":
      return booking.status === "confirmed" && !ended;
    case "past":
      return booking.status === "completed" || (booking.status === "confirmed" && ended);
    case "cancelled":
      return booking.status === "cancelled" || booking.status === "rejected";
    case "new":
      return isSinceLastLogin(booking.createdAt, previousLogin);
    default:
      return true;
  }
};

const DealerBookingsPage = async ({
  searchParams,
}: {
  searchParams: SearchParams;
}) => {
  const params = await searchParams;
  const [all, { user }] = await Promise.all([loadDealerBookings(), getDealerContext()]);
  const previousLogin = previousLoginAt(user.user_metadata);
  const now = new Date().getTime();
  const today = stockholmToday();

  const counts = Object.fromEntries(
    TABS.map(({ key }) => [key, all.filter((b) => inTab(b, key, now, today, previousLogin)).length]),
  ) as Record<TabKey, number>;

  const requestedTab = TABS.find((tab) => tab.key === params.tab)?.key;
  const tab: TabKey = requestedTab ?? "today";
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const needle = search.toLowerCase();

  const bookings = all
    .filter((b) => inTab(b, tab, now, today, previousLogin))
    .filter(
      (b) =>
        !needle ||
        [b.reference, b.customerName, b.motorcycleName, b.customerPhone ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(needle),
    )
    .sort((a, b) =>
      tab === "new"
        ? b.createdAt.localeCompare(a.createdAt)
        : tab === "today" || tab === "requests" || tab === "upcoming"
          ? a.startsAt.localeCompare(b.startsAt)
          : b.startsAt.localeCompare(a.startsAt),
    );

  const tabHref = (key: TabKey) =>
    `/dealer/dashboard/bookings?tab=${key}${search ? `&q=${encodeURIComponent(search)}` : ""}`;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Bookings" title="Test ride bookings" />

      {counts.requests > 0 && tab !== "requests" && (
        <Link
          href={tabHref("requests")}
          className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-orange-50 px-5 py-3 text-sm text-orange-900 ring-1 ring-orange-200 transition hover:bg-orange-100"
        >
          <span>
            <strong>
              {counts.requests} request{counts.requests === 1 ? "" : "s"} waiting for your answer.
            </strong>{" "}
            The customer gets an email when you answer.
          </span>
          <span className="font-bold">Answer</span>
        </Link>
      )}

      <div className="flex flex-col gap-3">
        <form className="flex gap-2 md:max-w-md">
          <input type="hidden" name="tab" value={tab} />
          <input
            name="q"
            type="search"
            defaultValue={search}
            placeholder="Search name, bike or reference"
            aria-label="Search bookings"
            className="min-w-0 flex-1 rounded-full border border-[var(--value-box-border)] bg-white px-4 py-2.5 text-sm outline-none"
          />
        </form>

        <nav className="-m-1 flex gap-1 overflow-x-auto p-1 [scrollbar-width:none] md:flex-wrap">
          {TABS.map(({ key, label }) => {
            const active = key === tab;

            return (
              <Link
                key={key}
                href={tabHref(key)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
                  active
                    ? "bg-[var(--navy)] text-white! shadow-sm"
                    : "bg-white text-[var(--text-secondary)]! ring-1 ring-[var(--border)] hover:ring-[var(--accent-blue)]"
                }`}
              >
                {label}
                <span
                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-extrabold ${
                    key === "requests" && counts.requests > 0
                      ? "bg-[var(--brand-orange)] text-white"
                      : active
                        ? "bg-white/20 text-white"
                        : "bg-[var(--value-box-bg)] text-[var(--label-ink)]"
                  }`}
                >
                  {counts[key]}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <section className="dt-card overflow-hidden">
        {bookings.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[var(--text-muted)]">
            {search
              ? `No bookings match “${search}”.`
              : tab === "today"
                ? "No test rides today."
                : tab === "requests"
                ? "No requests are waiting for you."
                : tab === "new"
                ? previousLogin
                  ? "No new bookings since your last login."
                  : "New bookings are counted from your next login."
                : "No bookings here."}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {bookings.map((booking) => (
              <BookingItem
                key={booking.id}
                booking={booking}
                action={
                  booking.status === "pending_dealer_confirmation" ? (
                    <Link
                      href={`/dealer/dashboard/bookings/${booking.id}`}
                      className={primaryButtonClass}
                    >
                      Answer
                    </Link>
                  ) : (
                    <BookingDayAction booking={booking} />
                  )
                }
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default DealerBookingsPage;
