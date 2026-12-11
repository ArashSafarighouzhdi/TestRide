import "server-only";

import { adminClient } from "@/lib/supabase/adminClient";
import { getOfferedMotorcycleIds } from "@/lib/supabase/queries";
import { withVersion } from "@/lib/booking/format";

type Row = Record<string, any>;

export type CustomerBooking = {
  booking: Row;
  name: string;
  image: string | null;
  dealerName: string;
  feedback: Row | null;
  bookAgainHref: string;
  motorcycleHref: string | null;
  isUpcoming: boolean;
};

export const getCustomerBookings = async (
  customerId: string,
): Promise<CustomerBooking[]> => {
  const db = adminClient as any;

  const { data: bookings, error: bookingsError } = await db
    .from("bookings")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (bookingsError) {
    throw new Error(`Could not load bookings: ${bookingsError.message}`);
  }

  const customerBookings: Row[] = bookings || [];

  if (customerBookings.length === 0) return [];

  const dealerMotorcycleIds = [
    ...new Set(customerBookings.map((booking) => booking.dealer_motorcycle_id).filter(Boolean)),
  ];
  const dealerIds = [
    ...new Set(customerBookings.map((booking) => booking.dealer_id).filter(Boolean)),
  ];
  const bookingIds = customerBookings.map((booking) => booking.id);

  const [dealerMotorcyclesResult, dealersResult, feedbackResult] = await Promise.all([
    dealerMotorcycleIds.length
      ? db.from("dealer_motorcycles").select("id, motorcycle_id").in("id", dealerMotorcycleIds)
      : { data: [], error: null },
    dealerIds.length
      ? db.from("dealers").select("id, name").in("id", dealerIds)
      : { data: [], error: null },
    db
      .from("booking_feedback")
      .select("*")
      .eq("customer_id", customerId)
      .in("booking_id", bookingIds),
  ]);

  if (dealerMotorcyclesResult.error) {
    throw new Error(`Could not load dealer motorcycles: ${dealerMotorcyclesResult.error.message}`);
  }
  if (dealersResult.error) {
    throw new Error(`Could not load dealers: ${dealersResult.error.message}`);
  }
  if (feedbackResult.error) {
    throw new Error(`Could not load feedback: ${feedbackResult.error.message}`);
  }

  const dealerMotorcycles: Row[] = dealerMotorcyclesResult.data || [];
  const motorcycleIds = [
    ...new Set(dealerMotorcycles.map((item) => item.motorcycle_id).filter(Boolean)),
  ];

  const [motorcyclesResult, imagesResult, offeredIds] = await Promise.all([
    motorcycleIds.length
      ? db.from("motorcycles").select("*").in("id", motorcycleIds)
      : { data: [], error: null },
    motorcycleIds.length
      ? db
          .from("motorcycle_images")
          .select("motorcycle_id, image_url, is_primary, sort_order")
          .in("motorcycle_id", motorcycleIds)
          .order("is_primary", { ascending: false })
          .order("sort_order", { ascending: true })
      : { data: [], error: null },
    getOfferedMotorcycleIds(),
  ]);

  if (motorcyclesResult.error) {
    throw new Error(`Could not load motorcycles: ${motorcyclesResult.error.message}`);
  }
  if (imagesResult.error) {
    throw new Error(`Could not load motorcycle images: ${imagesResult.error.message}`);
  }

  const dealerMotorcycleMap = new Map(dealerMotorcycles.map((item) => [item.id, item]));
  const motorcycleMap = new Map((motorcyclesResult.data as Row[]).map((item) => [item.id, item]));
  const dealerMap = new Map((dealersResult.data as Row[]).map((item) => [item.id, item]));
  const feedbackMap = new Map((feedbackResult.data as Row[]).map((item) => [item.booking_id, item]));

  const imageMap = new Map<string, string>();
  for (const image of imagesResult.data as Row[]) {
    if (!imageMap.has(image.motorcycle_id)) {
      imageMap.set(image.motorcycle_id, image.image_url);
    }
  }

  const now = new Date().getTime();

  return customerBookings.map((booking) => {
    const dealerMotorcycle = dealerMotorcycleMap.get(booking.dealer_motorcycle_id);
    const motorcycle = dealerMotorcycle
      ? motorcycleMap.get(dealerMotorcycle.motorcycle_id)
      : undefined;

    return {
      booking,
      name: withVersion(
        motorcycle?.display_name ||
          `${motorcycle?.brand || ""} ${motorcycle?.model || ""}`.trim() ||
          "Motorcycle",
        booking.motorcycle_snapshot,
      ),
      image: motorcycle ? imageMap.get(motorcycle.id) ?? null : null,
      dealerName: dealerMap.get(booking.dealer_id)?.name ?? "",
      feedback: feedbackMap.get(booking.id) ?? null,
      bookAgainHref:
        motorcycle && booking.dealer_id && offeredIds.has(motorcycle.id)
          ? `/motorcycles/${motorcycle.slug}/dealers/${booking.dealer_id}/availability`
          : "/motorcycles",
      motorcycleHref:
        motorcycle && offeredIds.has(motorcycle.id) ? `/motorcycles/${motorcycle.slug}` : null,
      isUpcoming:
        (booking.status === "pending_dealer_confirmation" ||
          booking.status === "confirmed") &&
        new Date(booking.test_ride_ends_at).getTime() > now,
    };
  });
};

export const getCustomerCounts = async (customerId: string) => {
  const db = adminClient as any;
  const nowIso = new Date().toISOString();

  const [upcomingResult, completedResult, feedbackResult] = await Promise.all([
    db
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .in("status", ["pending_dealer_confirmation", "confirmed"])
      .gt("test_ride_ends_at", nowIso),
    db.from("bookings").select("id").eq("customer_id", customerId).eq("status", "completed"),
    db.from("booking_feedback").select("booking_id").eq("customer_id", customerId),
  ]);

  const rated = new Set(((feedbackResult.data as Row[]) ?? []).map((item) => item.booking_id));
  const toRate = ((completedResult.data as Row[]) ?? []).filter((item) => !rated.has(item.id)).length;

  return { upcoming: upcomingResult.count ?? 0, toRate };
};
