import Link from "next/link";

import type { DealerBookingRow } from "@/lib/dealer/bookings";
import { formatDayShort, formatTime } from "@/lib/booking/format";
import StatusBadge from "./StatusBadge";

const BookingItem = ({
  booking,
  action,
  showDay = true,
}: {
  booking: DealerBookingRow;
  action?: React.ReactNode;
  showDay?: boolean;
}) => {
  return (
    <li className="flex items-center gap-3 px-4 py-3 transition hover:bg-[var(--table-row-hover)] sm:gap-4 sm:px-5">
      <Link
        href={`/dealer/dashboard/bookings/${booking.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4"
      >
        <span className="grid w-16 shrink-0 place-items-center rounded-2xl bg-[var(--value-box-bg)] px-2 py-2 text-center ring-1 ring-[var(--border)]">
          {showDay && (
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--label-ink)]">
              {formatDayShort(booking.startsAt)}
            </span>
          )}
          <span className="font-display block text-base text-[var(--heading-ink)]">
            {formatTime(booking.startsAt)}
          </span>
        </span>

        <span className="min-w-0">
          <span className="block truncate font-bold text-[var(--heading-ink)]">
            {booking.customerName}
          </span>
          <span className="block truncate text-sm text-[var(--label-ink)]">
            {booking.motorcycleName}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={booking.status} />
            {booking.checkedInAt && booking.status === "confirmed" && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                Checked in
              </span>
            )}
            {booking.hasSpecialRequest && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
                Special request
              </span>
            )}
          </span>
        </span>
      </Link>

      {action && <div className="shrink-0">{action}</div>}
    </li>
  );
};

export default BookingItem;
