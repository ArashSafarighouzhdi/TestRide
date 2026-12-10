import type { DealerBookingRow } from "@/lib/dealer/bookings";
import { stockholmToday } from "@/lib/dealer/schedule";
import BookingActionButton from "./BookingActionButton";
import { navyButtonClass, primaryButtonClass } from "./fields";

const hasStarted = (value: string) => new Date(value).getTime() <= Date.now();

const stockholmDay = (value: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date(value));

const smallClass = "w-full rounded-lg px-2 py-1 text-[11px] font-bold text-white! transition disabled:opacity-60";

const BookingDayAction = ({
  booking,
  small = false,
}: {
  booking: DealerBookingRow;
  small?: boolean;
}) => {
  if (booking.status !== "confirmed") return null;

  const onTheDay = stockholmDay(booking.startsAt) === stockholmToday();
  const started = hasStarted(booking.startsAt);

  if (!booking.checkedInAt && onTheDay) {
    return (
      <BookingActionButton
        bookingId={booking.id}
        change="check_in"
        label="Check in"
        className={small ? `${smallClass} bg-[var(--brand-orange)]` : primaryButtonClass}
      />
    );
  }

  if (booking.checkedInAt || started) {
    return (
      <BookingActionButton
        bookingId={booking.id}
        change="complete"
        label="Ride done"
        className={small ? `${smallClass} bg-[var(--navy)]` : navyButtonClass}
        confirmMessage={
          booking.checkedInAt
            ? undefined
            : "The customer is not checked in. Mark the ride as done anyway?"
        }
      />
    );
  }

  return null;
};

export default BookingDayAction;
