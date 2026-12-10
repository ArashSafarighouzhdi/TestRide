import type { FinalizeBookingResult } from "@/types/booking";

export const finalizeBooking = async (
  verificationId: string,
): Promise<FinalizeBookingResult> => {
  const response = await fetch("/api/bookings/finalize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ verificationId }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Could not finalize booking.");
  }

  if (!result.bookingId || !result.bookingReference || !result.status) {
    throw new Error("Invalid booking response.");
  }

  return result as FinalizeBookingResult;
};
