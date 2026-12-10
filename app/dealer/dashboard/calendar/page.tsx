import Link from "next/link";

import BookingDayAction from "@/components/DealerDashboard/BookingDayAction";

import { loadDealerBookings, type DealerBookingRow } from "@/lib/dealer/bookings";
import { stockholmToday } from "@/lib/dealer/schedule";
import PageHeader from "@/components/DealerDashboard/PageHeader";
import Window from "@/components/DealerDashboard/Window";
import { statusLabel } from "@/components/DealerDashboard/StatusBadge";

type SearchParams = Promise<{
  view?: string | string[];
  date?: string | string[];
  week?: string | string[];
}>;

type View = "month" | "week";

const TIME_ZONE = "Europe/Stockholm";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS_COLORS: Record<string, string> = {
  pending_dealer_confirmation: "border-l-amber-500 bg-amber-50",
  confirmed: "border-l-green-600 bg-green-50",
  completed: "border-l-blue-600 bg-blue-50",
  cancelled: "border-l-gray-400 bg-gray-50 opacity-60",
  rejected: "border-l-red-500 bg-red-50 opacity-60",
};

const STATUS_DOTS: Record<string, string> = {
  pending_dealer_confirmation: "bg-amber-500",
  confirmed: "bg-green-600",
  completed: "bg-blue-600",
  cancelled: "bg-gray-400",
  rejected: "bg-red-500",
};

const navButtonClass =
  "inline-flex items-center justify-center text-center rounded-full bg-white px-4 py-2 text-sm font-bold text-[var(--accent-blue)]! shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)]";

const toDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

const addDays = (value: string, days: number) => {
  const date = toDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const addMonths = (value: string, months: number) => {
  const date = toDate(value);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return target.toISOString().slice(0, 10);
};

const mondayOf = (value: string) => {
  const weekday = toDate(value).getUTCDay();
  return addDays(value, weekday === 0 ? -6 : 1 - weekday);
};

const stockholmDay = (value: string) => {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(
    new Date(value),
  );
};

const stockholmTime = (value: string) => {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
};

const formatUtcDay = (value: string, options: Intl.DateTimeFormatOptions) => {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    toDate(value),
  );
};

const dayHeading = (value: string) =>
  formatUtcDay(value, { weekday: "short", day: "numeric", month: "short" });

const href = (view: View, date: string) => {
  return `/dealer/dashboard/calendar?view=${view}&date=${date}`;
};

const BookingChip = ({ booking }: { booking: DealerBookingRow }) => {
  return (
    <div className="space-y-1">
      <Link
        href={`/dealer/dashboard/bookings/${booking.id}`}
        title={`${statusLabel(booking.status)} · ${booking.reference}`}
        className={`block rounded-xl border-l-4 px-2.5 py-2 text-xs text-[var(--text-primary)]! transition hover:brightness-95 ${
          STATUS_COLORS[booking.status] ?? "border-l-gray-400 bg-gray-50"
        }`}
      >
        <span className="block font-bold">
          {stockholmTime(booking.startsAt)}–{stockholmTime(booking.endsAt)}
        </span>
        <span className="block truncate">{booking.customerName}</span>
        <span className="block truncate text-[var(--label-ink)]">
          {booking.motorcycleName}
        </span>
        {booking.checkedInAt && (
          <span className="block font-semibold text-green-700">✓ Checked in</span>
        )}
      </Link>
      <BookingDayAction booking={booking} small />
    </div>
  );
};

const DealerCalendarPage = async ({
  searchParams,
}: {
  searchParams: SearchParams;
}) => {
  const params = await searchParams;
  const today = stockholmToday();
  const isDate = (value: unknown): value is string =>
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

  const view: View =
    params.view === "week" || (params.view !== "month" && isDate(params.week))
      ? "week"
      : "month";
  const date = isDate(params.date) ? params.date : isDate(params.week) ? params.week : today;

  const monthStart = `${date.slice(0, 7)}-01`;
  const monthEnd = addDays(addMonths(monthStart, 1), -1);
  const firstDay = view === "week" ? mondayOf(date) : mondayOf(monthStart);
  const lastDay = view === "week" ? addDays(firstDay, 6) : addDays(mondayOf(monthEnd), 6);
  const days: string[] = [];
  for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) days.push(day);

  const bookings = (await loadDealerBookings())
    .filter((booking) => {
      const day = stockholmDay(booking.startsAt);
      return day >= firstDay && day <= lastDay;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const byDay = new Map<string, DealerBookingRow[]>();
  for (const booking of bookings) {
    const day = stockholmDay(booking.startsAt);
    byDay.set(day, [...(byDay.get(day) ?? []), booking]);
  }

  const inPeriod = (day: string) =>
    view === "week" ? true : day >= monthStart && day <= monthEnd;
  const active = bookings.filter(
    (b) =>
      (b.status === "confirmed" || b.status === "pending_dealer_confirmation") &&
      inPeriod(stockholmDay(b.startsAt)),
  ).length;

  const title =
    view === "week"
      ? `${dayHeading(firstDay)} – ${dayHeading(lastDay)}`
      : formatUtcDay(monthStart, { month: "long", year: "numeric" });
  const previous = view === "week" ? addDays(date, -7) : addMonths(date, -1);
  const next = view === "week" ? addDays(date, 7) : addMonths(date, 1);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Calendar"
        title={title}
        description={`${active} active booking${active === 1 ? "" : "s"} this ${view}.`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-[var(--border)]">
          {(["month", "week"] as const).map((option) => (
            <Link
              key={option}
              href={href(option, date)}
              aria-current={view === option ? "page" : undefined}
              className={`inline-flex items-center justify-center rounded-full px-4 py-1.5 text-sm font-bold capitalize transition ${
                view === option
                  ? "bg-[var(--navy)] text-white!"
                  : "text-[var(--text-secondary)]! hover:text-[var(--accent-blue)]!"
              }`}
            >
              {option}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link href={href(view, previous)} className={navButtonClass} aria-label={`Previous ${view}`}>
            Previous
          </Link>
          <Link href={href(view, today)} className={navButtonClass}>
            Today
          </Link>
          <Link href={href(view, next)} className={navButtonClass} aria-label={`Next ${view}`}>
            Next
          </Link>
        </div>
      </div>

      {view === "week" ? (
        <Window title={`Week of ${dayHeading(firstDay)}`}>
          <div className="grid grid-cols-1 divide-y divide-[var(--border)] md:grid-cols-7 md:divide-x md:divide-y-0">
            {days.map((day) => {
              const dayBookings = byDay.get(day) ?? [];
              const isToday = day === today;

              return (
                <div key={day} className="md:min-h-40">
                  <p
                    className={`border-b border-[var(--border)] px-2 py-1.5 text-xs font-bold ${
                      isToday
                        ? "bg-[var(--brand-orange)] text-white"
                        : "bg-gradient-to-b from-[var(--table-header-start)] to-[var(--table-header-end)] text-[var(--table-header-text)]"
                    }`}
                  >
                    {dayHeading(day)}
                    {isToday && " · Today"}
                  </p>

                  <ul className="space-y-1.5 p-1.5">
                    {dayBookings.length === 0 && (
                      <li className="px-1 py-2 text-xs text-[var(--text-muted)]">—</li>
                    )}
                    {dayBookings.map((booking) => (
                      <li key={booking.id}>
                        <BookingChip booking={booking} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Window>
      ) : (
        <section className="dt-card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[var(--border)] bg-gradient-to-b from-[var(--table-header-start)] to-[var(--table-header-end)]">
            {WEEKDAYS.map((weekday) => (
              <p
                key={weekday}
                className="px-1 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-[var(--table-header-text)] sm:px-2 sm:text-left"
              >
                {weekday}
              </p>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((day, index) => {
              const dayBookings = byDay.get(day) ?? [];
              const isToday = day === today;
              const outside = day < monthStart || day > monthEnd;
              const shown = dayBookings.slice(0, 3);
              const more = dayBookings.length - shown.length;

              return (
                <div
                  key={day}
                  className={`min-h-16 border-[var(--border)] p-1 sm:min-h-24 sm:p-1.5 [@media(min-width:640px)_and_(max-height:820px)]:min-h-19 ${
                    index % 7 !== 6 ? "border-r" : ""
                  } ${index < days.length - 7 ? "border-b" : ""} ${
                    outside ? "bg-[var(--value-box-bg)]" : ""
                  }`}
                >
                  <Link
                    href={href("week", day)}
                    title={`Open the week of ${dayHeading(day)}`}
                    className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition hover:ring-2 hover:ring-[var(--accent-blue)] ${
                      isToday
                        ? "bg-[var(--brand-orange)] text-white!"
                        : outside
                          ? "text-[var(--text-muted)]!"
                          : "text-[var(--heading-ink)]!"
                    }`}
                  >
                    {Number(day.slice(8))}
                  </Link>

                  {dayBookings.length > 0 && (
                    <Link
                      href={href("week", day)}
                      className="mt-1 flex flex-wrap gap-0.5 px-1 sm:hidden"
                      aria-label={`${dayBookings.length} bookings`}
                    >
                      {dayBookings.slice(0, 6).map((booking) => (
                        <span
                          key={booking.id}
                          className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[booking.status] ?? "bg-gray-400"}`}
                        />
                      ))}
                    </Link>
                  )}

                  <ul className="mt-1 hidden space-y-1 sm:block">
                    {shown.map((booking) => (
                      <li key={booking.id}>
                        <Link
                          href={`/dealer/dashboard/bookings/${booking.id}`}
                          title={`${booking.customerName} · ${booking.motorcycleName} · ${statusLabel(booking.status)}`}
                          className={`block truncate rounded-md border-l-[3px] px-1.5 py-0.5 text-[11px] text-[var(--text-primary)]! transition hover:brightness-95 ${
                            STATUS_COLORS[booking.status] ?? "border-l-gray-400 bg-gray-50"
                          }`}
                        >
                          <strong>{stockholmTime(booking.startsAt)}</strong>{" "}
                          {booking.customerName}
                        </Link>
                      </li>
                    ))}
                    {more > 0 && (
                      <li>
                        <Link
                          href={href("week", day)}
                          className="block px-1.5 text-[11px] font-bold text-[var(--accent-blue)]!"
                        >
                          +{more} more
                        </Link>
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-4 text-xs text-[var(--label-ink)]">
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <span key={status} className="flex items-center gap-1.5">
            <span className={`inline-block h-3 w-3 rounded-sm border-l-4 ${color}`} />
            {statusLabel(status)}
          </span>
        ))}
      </div>
    </div>
  );
};

export default DealerCalendarPage;
