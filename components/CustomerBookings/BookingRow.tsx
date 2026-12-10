import Link from "next/link";

import type { CustomerBooking } from "@/lib/customer/bookings";
import { secondaryButtonClass } from "@/components/DealerDashboard/fields";

import { formatDate, formatTime, getStatusLabel, getStatusStyle } from "./format";

const BookingRow = ({ item }: { item: CustomerBooking }) => {
  const { booking } = item;

  return (
    <li className="flex flex-wrap items-center gap-4 px-5 py-4">
      <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] ring-1 ring-[var(--border)]">
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-contain mix-blend-multiply"
          />
        ) : (
          <span className="text-[10px] text-[var(--text-muted)]">No image</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-bold text-[var(--heading-ink)]">{item.name}</p>
        <p className="text-sm text-[var(--label-ink)]">
          {formatDate(booking.test_ride_starts_at)}, {formatTime(booking.test_ride_starts_at)}–
          {formatTime(booking.test_ride_ends_at)}
          {item.dealerName ? ` · ${item.dealerName}` : ""}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${getStatusStyle(booking.status)}`}
          >
            {getStatusLabel(booking.status)}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {booking.booking_reference}
          </span>
          {booking.customer_email && (
            <span className="text-[11px] text-[var(--text-muted)]">
              Booked with {booking.customer_email}
            </span>
          )}
        </div>
      </div>

      {!item.isUpcoming && (
        <Link href={item.bookAgainHref} className={secondaryButtonClass}>
          Book again
        </Link>
      )}
    </li>
  );
};

export default BookingRow;
