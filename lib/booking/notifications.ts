import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { adminClient } from "@/lib/supabase/adminClient";
import type { Database } from "@/lib/supabase/database.types";
import { sendEmail } from "@/lib/email/send";
import { getAppUrl } from "@/lib/appUrl";
import { withVersion } from "@/lib/booking/format";
import {
  customerBookingConfirmedEmail,
  customerBookingPendingEmail,
  customerBookingApprovedEmail,
  customerBookingRejectedEmail,
  customerBookingCancelledEmail,
  dealerNewBookingEmail,
  type BookingEmailData,
} from "@/lib/email/bookingTemplates";
import type { BookingAnswers } from "@/types/booking";

type Snapshot = Record<string, unknown>;

const text = (value: unknown): string | null => {
  return typeof value === "string" && value.trim() !== "" ? value : null;
};

const loadBookingEmailData = async (
  bookingId: string,
  db: SupabaseClient<Database> = adminClient,
): Promise<BookingEmailData> => {
  const { data: booking, error } = await db
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .single();

  if (error || !booking) {
    throw new Error(`Booking not found: ${error?.message}`);
  }

  const [customerResult, dealerResult] = await Promise.all([
    db
      .from("customer_profiles")
      .select("first_name, last_name, email, phone")
      .eq("user_id", booking.customer_id)
      .maybeSingle(),
    db
      .from("dealers")
      .select("email")
      .eq("id", booking.dealer_id)
      .maybeSingle(),
  ]);

  const customer = customerResult.data;
  const motorcycle = booking.motorcycle_snapshot as Snapshot;
  const dealer = booking.dealer_snapshot as Snapshot;

  return {
    reference: booking.booking_reference,
    status: booking.status,
    startsAt: booking.test_ride_starts_at,
    endsAt: booking.test_ride_ends_at,
    durationMinutes: booking.duration_minutes,
    createdAt: booking.created_at,
    motorcycleName: withVersion(text(motorcycle.display_name) ?? "Motorcycle", motorcycle),
    dealer: {
      name: text(dealer.name) ?? "Dealer",
      email: dealerResult.data?.email ?? text(dealer.email),
      phone: text(dealer.phone),
      address: [
        text(dealer.street),
        [text(dealer.postcode), text(dealer.city)].filter(Boolean).join(" "),
      ]
        .filter(Boolean)
        .join(", "),
      meetingInstructions: text(dealer.meeting_instructions),
      cancellationPolicy: text(dealer.cancellation_policy),
    },
    customer: {
      fullName:
        `${customer?.first_name ?? ""} ${customer?.last_name ?? ""}`.trim() ||
        "Customer",
      email: customer?.email ?? null,
      phone: customer?.phone ?? null,
    },
    answers: (booking.form_answers ?? {}) as BookingAnswers,
  };
};

const dealerBookingUrl = (bookingId: string) => {
  const appUrl = getAppUrl();
  return appUrl ? `${appUrl}/dealer/dashboard/bookings/${bookingId}` : null;
};

export const sendBookingCreatedEmails = async (bookingId: string) => {
  try {
    const data = await loadBookingEmailData(bookingId);
    const pending = data.status === "pending_dealer_confirmation";

    if (data.customer.email) {
      const email = pending
        ? customerBookingPendingEmail(data)
        : customerBookingConfirmedEmail(data);

      await sendEmail({
        to: data.customer.email,
        ...email,
        replyTo: data.dealer.email,
        idempotencyKey: `booking-created-customer/${bookingId}`,
      });
    } else {
      console.error("Customer email missing for booking", data.reference);
    }

    if (data.dealer.email) {
      await sendEmail({
        to: data.dealer.email,
        ...dealerNewBookingEmail(data, dealerBookingUrl(bookingId)),
        replyTo: data.customer.email,
        idempotencyKey: `booking-created-dealer/${bookingId}`,
      });
    } else {
      console.error("Dealer email missing for booking", data.reference);
    }
  } catch (error) {
    console.error(
      "Booking emails failed:",
      error instanceof Error ? error.message : String(error),
    );
  }
};

export const sendBookingDecisionEmail = async (
  bookingId: string,
  db: SupabaseClient<Database>,
): Promise<boolean> => {
  try {
    const data = await loadBookingEmailData(bookingId, db);

    if (!["confirmed", "rejected", "cancelled"].includes(data.status)) {
      return false;
    }

    if (!data.customer.email) {
      console.error("Customer email missing for booking", data.reference);
      return false;
    }

    const { data: booking } = await db
      .from("bookings")
      .select("dealer_response_message, cancellation_reason")
      .eq("id", bookingId)
      .single();

    const email =
      data.status === "confirmed"
        ? customerBookingApprovedEmail(data, booking?.dealer_response_message ?? null)
        : data.status === "rejected"
          ? customerBookingRejectedEmail(data, booking?.dealer_response_message ?? null)
          : customerBookingCancelledEmail(data, booking?.cancellation_reason ?? null);

    return await sendEmail({
      to: data.customer.email,
      ...email,
      replyTo: data.dealer.email,
      idempotencyKey: `booking-${data.status}-customer/${bookingId}`,
    });
  } catch (error) {
    console.error(
      "Booking decision email failed:",
      error instanceof Error ? error.message : String(error),
    );
    return false;
  }
};
