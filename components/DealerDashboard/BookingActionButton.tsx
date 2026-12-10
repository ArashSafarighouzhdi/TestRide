"use client";

import { useActionState } from "react";

import { ChangeBookingStatus } from "@/actions/dealer-booking-actions";

const BookingActionButton = ({
  bookingId,
  change,
  label,
  className,
  confirmMessage,
}: {
  bookingId: string;
  change: "check_in" | "complete";
  label: string;
  className: string;
  confirmMessage?: string;
}) => {
  const [state, formAction, pending] = useActionState(ChangeBookingStatus, null);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
      className={`inline-flex flex-col items-end gap-1 ${className.includes("w-full") ? "w-full" : ""}`}
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="change" value={change} />
      <button type="submit" disabled={pending} className={className}>
        {pending ? "Saving..." : label}
      </button>
      {state?.error && (
        <span className="text-xs font-semibold text-red-600">{state.error}</span>
      )}
    </form>
  );
};

export default BookingActionButton;
