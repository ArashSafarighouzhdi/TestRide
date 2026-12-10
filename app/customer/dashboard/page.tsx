import Link from "next/link";
import { redirect } from "next/navigation";

import { getCustomerAccount } from "@/lib/customer/account";
import { getCustomerBookings } from "@/lib/customer/bookings";
import CustomerShell from "@/components/CustomerShell";
import BookingRow from "@/components/CustomerBookings/BookingRow";
import { formatDate, formatTime } from "@/components/CustomerBookings/format";
import { primaryButtonClass } from "@/components/DealerDashboard/fields";

export const dynamic = "force-dynamic";

const CustomerDashboardPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; booked?: string }>;
}) => {
  const { section, booked } = await searchParams;

  if (section === "profile") redirect("/customer/profile");
  if (section === "garage") redirect("/customer/garage");

  const { user, firstName } = await getCustomerAccount();
  const bookings = await getCustomerBookings(user.id);

  const upcoming = bookings
    .filter((item) => item.isUpcoming)
    .sort((a, b) =>
      String(a.booking.test_ride_starts_at).localeCompare(String(b.booking.test_ride_starts_at)),
    );
  const other = bookings
    .filter((item) => !item.isUpcoming && item.booking.status !== "completed")
    .sort((a, b) =>
      String(b.booking.test_ride_starts_at).localeCompare(String(a.booking.test_ride_starts_at)),
    );
  const toRate = bookings.filter(
    (item) => item.booking.status === "completed" && !item.feedback,
  ).length;
  const next = upcoming[0];

  return (
    <CustomerShell active="bookings" firstName={firstName} upcoming={upcoming.length} toRate={toRate}>
      {booked && (
        <p className="rounded-[22px] bg-emerald-50 px-5 py-4 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <strong>Your test ride is booked.</strong> We have sent you an email.
          If the dealer needs to confirm it, you get another email when they
          answer.
        </p>
      )}

      {toRate > 0 && (
        <Link
          href="/customer/garage"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-orange-50 px-5 py-3.5 text-sm text-orange-900 ring-1 ring-orange-200 transition hover:ring-[var(--brand-orange)]"
        >
          <span>
            <strong>
              {toRate} test ride{toRate === 1 ? " is" : "s are"} waiting for your
              feedback.
            </strong>{" "}
            It helps the dealer and other riders.
          </span>
          <span className="rounded-full bg-[var(--brand-orange)] px-4 py-1.5 text-center text-xs font-bold text-white">
            Rate now
          </span>
        </Link>
      )}

      {next && (
        <section className="dt-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
          <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] p-2 sm:w-48">
            {next.image ? (
              <img
                src={next.image}
                alt={next.name}
                className="h-full w-full object-contain mix-blend-multiply"
              />
            ) : (
              <span className="text-sm text-[var(--text-muted)]">No image</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="dt-eyebrow">Your next test ride</p>
            <h2 className="mt-1 text-xl text-[var(--heading-ink)]">{next.name}</h2>
            <p className="font-display mt-2 text-lg text-[var(--heading-ink)]">
              {formatDate(next.booking.test_ride_starts_at)},{" "}
              {formatTime(next.booking.test_ride_starts_at)}–
              {formatTime(next.booking.test_ride_ends_at)}
            </p>
            <p className="text-sm text-[var(--label-ink)]">
              {next.dealerName}
              {next.booking.booking_reference ? ` · ${next.booking.booking_reference}` : ""}
            </p>
            <p
              className={`mt-3 rounded-2xl px-4 py-2.5 text-sm ring-1 ${
                next.booking.status === "confirmed"
                  ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                  : "bg-amber-50 text-amber-900 ring-amber-200"
              }`}
            >
              {next.booking.status === "confirmed"
                ? "Confirmed. Bring your driving licence and ID."
                : "Waiting for the dealer to confirm. You get an email when they answer."}
            </p>
          </div>
        </section>
      )}

      <section className="dt-card overflow-hidden">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h1 className="text-lg text-[var(--heading-ink)]">My Bookings</h1>
          <p className="mt-0.5 text-sm text-[var(--label-ink)]">
            {upcoming.length
              ? `${upcoming.length} upcoming test ride${upcoming.length === 1 ? "" : "s"}`
              : "No upcoming test rides"}
          </p>
        </div>

        {upcoming.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]">
            {upcoming.map((item) => (
              <BookingRow key={item.booking.id} item={item} />
            ))}
          </ul>
        ) : (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-[var(--label-ink)]">
              Pick a motorcycle, choose a time and sign with BankID. It takes a
              few minutes.
            </p>
            <Link href="/motorcycles" className={`${primaryButtonClass} mt-4`}>
              {bookings.length ? "Book a test ride" : "Book your first test ride"}
            </Link>
          </div>
        )}

        {other.length > 0 && (
          <details className="group border-t border-[var(--border)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-[var(--value-box-bg)] px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--label-ink)]">
              <span>Cancelled, declined or not completed ({other.length})</span>
              <span className="normal-case tracking-normal text-[var(--accent-blue)] group-open:hidden">
                Show
              </span>
            </summary>
            <ul className="divide-y divide-[var(--border)]">
              {other.map((item) => (
                <BookingRow key={item.booking.id} item={item} />
              ))}
            </ul>
          </details>
        )}
      </section>
    </CustomerShell>
  );
};

export default CustomerDashboardPage;
