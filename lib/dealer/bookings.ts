import "server-only";

import { getDealerContext } from "@/lib/dealer/context";
import { withVersion } from "@/lib/booking/format";

export const BOOKING_STATUSES = [
  "pending_dealer_confirmation",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
] as const;

export type BookingStatusValue = (typeof BOOKING_STATUSES)[number];

export type DealerBookingRow = {
  id: string;
  reference: string;
  status: BookingStatusValue;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  checkedInAt: string | null;
  motorcycleName: string;
  customerName: string;
  customerPhone: string | null;
  hasSpecialRequest: boolean;
  specialRequest: string | null;
};

type Snapshot = Record<string, unknown>;

export const loadDealerBookings = async (): Promise<DealerBookingRow[]> => {
  const { supabase, dealer } = await getDealerContext();

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select(
      "id, booking_reference, status, test_ride_starts_at, test_ride_ends_at, created_at, checked_in_at, customer_id, motorcycle_snapshot, special_requests, additional_comments, form_answers",
    )
    .eq("dealer_id", dealer.id)
    .order("test_ride_starts_at", { ascending: false })
    .limit(500);

  if (error) {
    throw new Error(`Could not load bookings: ${error.message}`);
  }

  const customerIds = [...new Set(bookings.map((b) => b.customer_id))];

  const { data: customers, error: customerError } = customerIds.length
    ? await supabase
        .from("customer_profiles")
        .select("user_id, first_name, last_name, phone")
        .in("user_id", customerIds)
    : { data: [], error: null };

  if (customerError) {
    console.error("Could not load customers:", customerError.message);
  }

  const customerById = new Map(
    (customers ?? []).map((c) => [
      c.user_id,
      {
        name: `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim(),
        phone: c.phone ?? null,
      },
    ]),
  );

  return bookings.map((b) => {
    const motorcycle = (b.motorcycle_snapshot ?? {}) as Snapshot;
    const answers = (b.form_answers ?? {}) as Snapshot;
    const specialRequests = Array.isArray(b.special_requests)
      ? b.special_requests
      : [];

    return {
      id: b.id,
      reference: b.booking_reference,
      status: b.status as BookingStatusValue,
      startsAt: b.test_ride_starts_at,
      endsAt: b.test_ride_ends_at,
      createdAt: b.created_at,
      checkedInAt: b.checked_in_at,
      motorcycleName: withVersion(
        typeof motorcycle.display_name === "string"
          ? motorcycle.display_name
          : "Motorcycle",
        motorcycle,
      ),
      customerName: customerById.get(b.customer_id)?.name || "Customer",
      customerPhone: customerById.get(b.customer_id)?.phone ?? null,
      hasSpecialRequest:
        answers.hasSpecialRequest === true || specialRequests.length > 0,
      specialRequest:
        b.additional_comments ??
        (typeof answers.specialRequest === "string"
          ? answers.specialRequest
          : null),
    };
  });
};
