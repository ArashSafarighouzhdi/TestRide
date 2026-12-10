import Link from "next/link";

import { getDealerContext } from "@/lib/dealer/context";
import { loadDealerBookings, type DealerBookingRow } from "@/lib/dealer/bookings";
import { getOpeningHours, hasOpeningHours } from "@/lib/dealer/hours";
import { getReadiness } from "@/lib/dealer/readiness";
import { isSinceLastLogin, previousLoginAt } from "@/lib/dealer/lastLogin";
import { keepSchedulesFresh, stockholmToday } from "@/lib/dealer/schedule";
import PageHeader from "@/components/DealerDashboard/PageHeader";
import Window from "@/components/DealerDashboard/Window";
import {
  BarList,
  ColumnChart,
  ProgressRing,
  StackedBar,
} from "@/components/DealerDashboard/OverviewCharts";

const TIME_ZONE = "Europe/Stockholm";
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const stockholmDay = (value: string | Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(new Date(value));

const stockholmHour = (value: string) =>
  Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" }).format(
      new Date(value),
    ),
  );

const stockholmWeekday = (value: string) =>
  WEEKDAYS.indexOf(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short" }).format(new Date(value)),
  );

const greeting = () => {
  const hour = stockholmHour(new Date().toISOString());
  return hour < 10 ? "Good morning" : hour < 18 ? "Hello" : "Good evening";
};

const shortDay = (day: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );

const isActive = (booking: DealerBookingRow) =>
  booking.status === "confirmed" ||
  booking.status === "completed" ||
  booking.status === "pending_dealer_confirmation";

const bookingStats = (bookings: DealerBookingRow[]) => {
  const now = Date.now();
  const today = stockholmToday();
  const active = bookings.filter(isActive);

  const createdWithin = (fromDaysAgo: number, toDaysAgo: number) =>
    bookings.filter((booking) => {
      const age = now - new Date(booking.createdAt).getTime();
      return age >= toDaysAgo * DAY_MS && age < fromDaysAgo * DAY_MS;
    }).length;

  const perDay = new Map<string, number>();
  for (const booking of active) {
    const day = stockholmDay(booking.startsAt);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const todayNoon = new Date(`${today}T12:00:00Z`).getTime();
  const last30 = Array.from({ length: 30 }, (_, index) => {
    const day = new Date(todayNoon - (29 - index) * DAY_MS).toISOString().slice(0, 10);
    const value = perDay.get(day) ?? 0;
    return {
      label: shortDay(day),
      value,
      title: `${shortDay(day)}: ${value} test ride${value === 1 ? "" : "s"}`,
      showLabel: index % 5 === 4 || index === 29,
      highlight: day === today,
    };
  });

  const weekdays = WEEKDAYS.map((label, index) => {
    const value = active.filter((booking) => stockholmWeekday(booking.startsAt) === index).length;
    return { label, value, title: `${label}: ${value} test ride${value === 1 ? "" : "s"}` };
  });

  const hourCounts = new Map<number, number>();
  for (const booking of active) {
    const hour = stockholmHour(booking.startsAt);
    hourCounts.set(hour, (hourCounts.get(hour) ?? 0) + 1);
  }
  const usedHours = [...hourCounts.keys()];
  const firstHour = Math.min(9, ...usedHours);
  const lastHour = Math.max(17, ...usedHours);
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, index) => {
    const hour = firstHour + index;
    const value = hourCounts.get(hour) ?? 0;
    return {
      label: String(hour).padStart(2, "0"),
      value,
      title: `${String(hour).padStart(2, "0")}:00: ${value} test ride${value === 1 ? "" : "s"}`,
    };
  });

  const perMotorcycle = new Map<string, number>();
  for (const booking of active) {
    perMotorcycle.set(booking.motorcycleName, (perMotorcycle.get(booking.motorcycleName) ?? 0) + 1);
  }
  const topMotorcycles = [...perMotorcycle.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const recent = bookings.filter((booking) => {
    const starts = new Date(booking.startsAt).getTime();
    return starts >= now - 90 * DAY_MS && new Date(booking.endsAt).getTime() < now;
  });
  const outcomes = [
    { label: "Completed", value: recent.filter((b) => b.status === "completed").length, color: "bg-emerald-500" },
    { label: "Not marked done", value: recent.filter((b) => b.status === "confirmed").length, color: "bg-amber-400" },
    { label: "Cancelled", value: recent.filter((b) => b.status === "cancelled").length, color: "bg-rose-500" },
    { label: "Rejected", value: recent.filter((b) => b.status === "rejected").length, color: "bg-slate-400" },
  ];

  const newThisPeriod = createdWithin(30, 0);
  const newLastPeriod = createdWithin(60, 30);

  return {
    requests: bookings.filter((b) => b.status === "pending_dealer_confirmation").length,
    today: bookings.filter(
      (b) => (b.status === "confirmed" || b.status === "completed") && stockholmDay(b.startsAt) === today,
    ).length,
    toCheckIn: bookings.filter(
      (b) => b.status === "confirmed" && !b.checkedInAt && stockholmDay(b.startsAt) === today,
    ).length,
    newThisPeriod,
    trend:
      newLastPeriod === 0
        ? null
        : Math.round(((newThisPeriod - newLastPeriod) / newLastPeriod) * 100),
    last30,
    weekdays,
    hours,
    topMotorcycles,
    outcomes,
  };
};

const setupStatus = async () => {
  const { supabase, dealer } = await getDealerContext();

  const [hours, photosResult, motorcyclesResult] = await Promise.all([
    getOpeningHours(supabase, dealer.id),
    supabase.from("dealer_photos").select("kind").eq("dealer_id", dealer.id),
    supabase
      .from("dealer_motorcycles")
      .select("id, is_available_for_test_rides, motorcycles(display_name)")
      .eq("dealer_id", dealer.id),
  ]);

  const photos = photosResult.data ?? [];
  const motorcycles = motorcyclesResult.data ?? [];
  const readiness = await getReadiness(
    supabase,
    motorcycles.map((dm) => dm.id),
  );

  const notReady = motorcycles
    .map((dm) => {
      const check = readiness.get(dm.id);
      const reason = !check?.hasHours
        ? "needs test ride times"
        : !check.hasReadyBike
          ? "has no bike ready"
          : !check.hasFreeTimes
            ? "has no free times"
            : !dm.is_available_for_test_rides
          ? "has bookings turned off"
          : null;
      return reason
        ? { id: dm.id, name: dm.motorcycles?.display_name ?? "A motorcycle", reason }
        : null;
    })
    .filter((item) => item !== null);

  const bookable = motorcycles.length - notReady.length;

  const steps = [
    {
      label: "Opening hours are set",
      score: hasOpeningHours(hours) ? 1 : 0,
      href: "/dealer/dashboard/profile",
    },
    {
      label: "Logo uploaded",
      score: photos.some((photo) => photo.kind === "logo") ? 1 : 0,
      href: "/dealer/dashboard/profile",
    },
    {
      label: "Showroom photos added",
      score: photos.some((photo) => photo.kind === "showroom") ? 1 : 0,
      href: "/dealer/dashboard/profile",
    },
    {
      label: "At least one motorcycle added",
      score: motorcycles.length > 0 ? 1 : 0,
      href: "/dealer/dashboard/motorcycles#add",
    },
    {
      label: motorcycles.length
        ? `Motorcycles customers can book: ${bookable} of ${motorcycles.length}`
        : "Motorcycles customers can book",
      score: motorcycles.length ? bookable / motorcycles.length : 0,
      href: "/dealer/dashboard/motorcycles",
    },
  ];

  return {
    percent: Math.round((steps.reduce((sum, step) => sum + step.score, 0) / steps.length) * 100),
    steps,
    notReady,
  };
};

const StatCard = ({
  href,
  label,
  value,
  note,
  tile,
  highlight = false,
}: {
  href: string;
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  tile: string;
  highlight?: boolean;
}) => (
  <Link
    href={href}
    className={`dt-card dt-card-link flex items-center gap-4 p-4 ${
      highlight ? "ring-2 ring-[var(--brand-orange)]" : ""
    }`}
  >
    <span
      className={`font-display grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-lg text-white shadow-sm ${tile}`}
    >
      {value}
    </span>
    <span className="min-w-0">
      <span className="block text-sm font-bold leading-snug text-[var(--heading-ink)]">{label}</span>
      {note && <span className="block text-xs text-[var(--label-ink)]">{note}</span>}
    </span>
  </Link>
);

const DealerOverviewPage = async () => {
  const { supabase, user, dealer } = await getDealerContext();

  try {
    await keepSchedulesFresh(supabase, dealer.id);
  } catch (error) {
    console.error(
      "Schedule refresh failed:",
      error instanceof Error ? error.message : String(error),
    );
  }

  const [bookings, setup] = await Promise.all([loadDealerBookings(), setupStatus()]);
  const stats = bookingStats(bookings);
  const previousLogin = previousLoginAt(user.user_metadata);
  const sinceLastLogin = bookings.filter((booking) =>
    isSinceLastLogin(booking.createdAt, previousLogin),
  ).length;

  const ids = bookings.map((booking) => booking.id);
  const { data: feedback } = ids.length
    ? await supabase.from("booking_feedback").select("overall_rating").in("booking_id", ids)
    : { data: [] };
  const ratings = (feedback ?? []).map((item) => item.overall_rating);
  const rating = ratings.length
    ? (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat("en-GB", {
          timeZone: TIME_ZONE,
          weekday: "long",
          day: "numeric",
          month: "long",
        }).format(new Date())}
        title={`${greeting()}, ${dealer.name}`}
        description={
          stats.requests || stats.toCheckIn
            ? [
                stats.requests &&
                  `${stats.requests} request${stats.requests === 1 ? "" : "s"} to answer`,
                stats.toCheckIn &&
                  `${stats.toCheckIn} customer${stats.toCheckIn === 1 ? "" : "s"} to check in today`,
              ]
                .filter(Boolean)
                .join(" · ")
            : "Nothing needs your attention right now."
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          href="/dealer/dashboard/bookings?tab=new"
          label="New since your last login"
          value={sinceLastLogin}
          note={
            previousLogin
              ? `Last login ${new Intl.DateTimeFormat("en-GB", {
                  timeZone: TIME_ZONE,
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(previousLogin))}`
              : "Counted from your next login"
          }
          tile="from-violet-500 to-fuchsia-500"
          highlight={sinceLastLogin > 0}
        />
        <StatCard
          href="/dealer/dashboard/bookings?tab=requests"
          label="Waiting for your answer"
          value={stats.requests}
          note={stats.requests ? "Answer them" : "All answered"}
          tile="from-orange-500 to-rose-500"
          highlight={stats.requests > 0}
        />
        <StatCard
          href="/dealer/dashboard/bookings?tab=today"
          label="Test rides today"
          value={stats.today}
          note={stats.toCheckIn ? `${stats.toCheckIn} to check in` : "Open today's list"}
          tile="from-emerald-500 to-teal-500"
        />
        <StatCard
          href="/dealer/dashboard/bookings?tab=all"
          label="New bookings, last 30 days"
          value={stats.newThisPeriod}
          note={
            stats.trend === null ? (
              "No bookings the 30 days before"
            ) : (
              <span className={stats.trend >= 0 ? "font-bold text-emerald-700" : "font-bold text-rose-600"}>
                {stats.trend >= 0 ? "▲" : "▼"} {Math.abs(stats.trend)}% from the 30 days before
              </span>
            )
          }
          tile="from-sky-500 to-indigo-500"
        />
        <StatCard
          href="/dealer/dashboard/feedback"
          label="Customer rating"
          value={rating ?? "–"}
          note={
            ratings.length
              ? `★ from ${ratings.length} review${ratings.length === 1 ? "" : "s"}`
              : "No reviews yet"
          }
          tile="from-amber-400 to-orange-500"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Window
          title="Test rides, last 30 days"
          description="By the day of the test ride. Today is orange."
        >
          <div className="px-5 py-5">
            <ColumnChart data={stats.last30} height="h-44" />
          </div>
        </Window>

        <Window title="Showroom setup" description="What customers need before they can book you.">
          <div className="flex flex-col items-center gap-5 px-5 py-5 sm:flex-row sm:items-start lg:flex-col lg:items-center xl:flex-row xl:items-start">
            <ProgressRing percent={setup.percent} />
            <ul className="w-full min-w-0 space-y-2 text-sm">
              {setup.steps.map((step) => {
                const done = step.score >= 1;
                return (
                  <li key={step.label}>
                    <Link
                      href={step.href}
                      className="flex items-start gap-2 rounded-lg text-[var(--heading-ink)]! hover:underline"
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                          done ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-600"
                        }`}
                      >
                        {done ? "✓" : "!"}
                      </span>
                      <span className={done ? "" : "font-semibold"}>{step.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {setup.notReady.length > 0 && (
            <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
              {setup.notReady.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="min-w-0">
                    <strong className="text-[var(--heading-ink)]">{item.name}</strong>{" "}
                    <span className="text-[var(--label-ink)]">{item.reason}</span>
                  </span>
                  <Link
                    href={`/dealer/dashboard/motorcycles/${item.id}`}
                    className="shrink-0 text-xs font-bold text-[var(--accent-blue)] hover:underline"
                  >
                    Complete it
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Window>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Window title="Busiest days" description="All test rides, by weekday.">
          <div className="px-5 py-5">
            <ColumnChart data={stats.weekdays} color="bg-teal-500" />
          </div>
        </Window>

        <Window title="Busiest hours" description="All test rides, by start time.">
          <div className="px-5 py-5">
            <ColumnChart data={stats.hours} color="bg-indigo-500" />
          </div>
        </Window>

        <Window title="Most booked motorcycles" description="Top 5, all test rides.">
          <div className="px-5 py-5">
            <BarList data={stats.topMotorcycles} empty="No bookings yet." />
          </div>
        </Window>
      </div>

      <Window
        title="How test rides ended"
        description="Test rides of the last 90 days. “Not marked done” means nobody pressed Ride done, maybe a no-show."
      >
        <div className="px-5 py-5">
          <StackedBar parts={stats.outcomes} />
        </div>
      </Window>
    </div>
  );
};

export default DealerOverviewPage;
