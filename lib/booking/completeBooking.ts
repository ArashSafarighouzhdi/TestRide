import "server-only";

import { adminClient } from "@/lib/supabase/adminClient";
import { sendBookingCreatedEmails } from "@/lib/booking/notifications";
import type { FinalizeBookingResult } from "@/types/booking";

const STATUS_LABELS = {
  pending_dealer_confirmation: "Pending Dealer Confirmation",
  confirmed: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
} as const;

const UNAVAILABLE_ERRORS = [
  "not open",
  "No physical motorcycle",
  "minimum booking notice",
  "blocked",
  "not available for test rides",
  "no_overlapping_active_unit_bookings",
];

export class BookingUnavailableError extends Error {}

export const completeBookingFromVerification = async (
  verificationId: string,
): Promise<FinalizeBookingResult> => {
  const { data, error } = await adminClient.rpc(
    "create_booking_from_verification",
    { p_verification_id: verificationId },
  );

  if (error) {
    if (error.message.includes("version")) {
      throw new BookingUnavailableError(
        "Sorry, this version is no longer offered by the dealer. Your booking was not saved. Please choose the motorcycle again.",
      );
    }

    if (UNAVAILABLE_ERRORS.some((text) => error.message.includes(text))) {
      throw new BookingUnavailableError(
        "Sorry, this time was just booked or is no longer available. Your booking was not saved. Please choose another time.",
      );
    }

    throw new Error(`Booking could not be created: ${error.message}`);
  }

  const booking = data?.[0];

  if (!booking) {
    throw new Error("Booking could not be created: empty result.");
  }

  await sendBookingCreatedEmails(booking.out_booking_id);

  return {
    bookingId: booking.out_booking_id,
    bookingReference: booking.out_booking_reference,
    status: STATUS_LABELS[booking.out_status],
  };
};
