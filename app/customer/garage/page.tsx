import Link from "next/link";

import { getCustomerAccount } from "@/lib/customer/account";
import { getCustomerBookings, type CustomerBooking } from "@/lib/customer/bookings";
import CustomerShell from "@/components/CustomerShell";
import RateForm from "@/components/CustomerBookings/RateForm";
import { formatDate } from "@/components/CustomerBookings/format";
import { primaryButtonClass, secondaryButtonClass } from "@/components/DealerDashboard/fields";

export const dynamic = "force-dynamic";

const Stars = ({ rating }: { rating: number }) => {
  return (
    <span className="tracking-wide text-[var(--brand-orange)]">
      {"★".repeat(rating)}
      <span className="text-[var(--line)]">{"★".repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
};

const MotorcycleLink = ({
  href,
  label,
  children,
}: {
  href: string | null;
  label: string;
  children: React.ReactNode;
}) => {
  if (!href) return <>{children}</>;

  return (
    <Link href={href} title={`See ${label}`} className="group/moto block">
      {children}
    </Link>
  );
};

const GarageCard = ({ item }: { item: CustomerBooking }) => {
  const rating = item.feedback?.overall_rating ?? item.feedback?.motorcycle_rating;

  return (
    <li
      className={`dt-card flex flex-col overflow-hidden ${
        item.feedback ? "" : "ring-2 ring-[var(--brand-orange)]"
      }`}
    >
      <MotorcycleLink href={item.motorcycleHref} label={item.name}>
        <div className="flex h-40 items-center justify-center bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] p-3">
          {item.image ? (
            <img
              src={item.image}
              alt={item.name}
              className="h-full w-full object-contain mix-blend-multiply transition duration-300 group-hover/moto:scale-105"
            />
          ) : (
            <span className="text-sm text-[var(--text-muted)]">No image</span>
          )}
        </div>
      </MotorcycleLink>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg text-[var(--heading-ink)]">
          <MotorcycleLink href={item.motorcycleHref} label={item.name}>
            <span className="transition group-hover/moto:text-[var(--brand-orange)]">
              {item.name}
            </span>
          </MotorcycleLink>
        </h2>
        <p className="text-sm text-[var(--label-ink)]">
          {formatDate(item.booking.test_ride_starts_at)}
          {item.dealerName ? ` · ${item.dealerName}` : ""}
        </p>

        {item.feedback ? (
          <>
            <p className="mt-3 text-sm text-[var(--label-ink)]">
              Your rating {rating ? <Stars rating={rating} /> : "—"}
            </p>
            <div className="mt-auto pt-4">
              <Link href={item.bookAgainHref} className={`${secondaryButtonClass} w-full`}>
                Book again
              </Link>
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-2xl bg-orange-50/60 p-4 ring-1 ring-orange-200">
            <p className="mb-3 text-sm font-bold text-[var(--heading-ink)]">
              How was your test ride?
            </p>
            <RateForm bookingId={item.booking.id} />
          </div>
        )}
      </div>
    </li>
  );
};

const CustomerGaragePage = async () => {
  const { user, firstName } = await getCustomerAccount();
  const bookings = await getCustomerBookings(user.id);

  const byNewest = (a: CustomerBooking, b: CustomerBooking) =>
    String(b.booking.test_ride_starts_at).localeCompare(String(a.booking.test_ride_starts_at));

  const done = bookings.filter((item) => item.booking.status === "completed");
  const toRate = done.filter((item) => !item.feedback).sort(byNewest);
  const rated = done.filter((item) => item.feedback).sort(byNewest);
  const upcoming = bookings.filter((item) => item.isUpcoming).length;

  return (
    <CustomerShell active="garage" firstName={firstName} upcoming={upcoming} toRate={toRate.length}>
      <div>
        <h1 className="text-2xl text-[var(--heading-ink)]">My Garage</h1>
        <p className="mt-1 text-sm text-[var(--label-ink)]">
          {done.length
            ? `${done.length} test ride${done.length === 1 ? "" : "s"} done`
            : "Motorcycles you have test ridden"}
          {toRate.length > 0 && (
            <span className="font-semibold text-orange-700">
              {" "}
              · {toRate.length} waiting for your feedback
            </span>
          )}
        </p>
      </div>

      {done.length === 0 ? (
        <section className="dt-card px-6 py-10 text-center">
          <p className="text-sm text-[var(--label-ink)]">
            Your garage is empty. After a test ride, the motorcycle shows up
            here and you can rate it.
          </p>
          <Link href="/motorcycles" className={`${primaryButtonClass} mt-4`}>
            Book a test ride
          </Link>
        </section>
      ) : (
        <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...toRate, ...rated].map((item) => (
            <GarageCard key={item.booking.id} item={item} />
          ))}
        </ul>
      )}
    </CustomerShell>
  );
};

export default CustomerGaragePage;
