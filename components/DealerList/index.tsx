import { createClient } from "@/lib/supabase/serverClient";
import type { Dealer } from "@/types/dealer";
import DealerCard from "@/components/DealerCard";
import { getOfferedVersions } from "@/lib/booking/versions";

type DealerListProps = {
  motorcycleId: string;
  motorcycleSlug: string;
  postcode?: string;
};

const DealerList = async ({
  motorcycleId,
  motorcycleSlug,
  postcode = "",
}: DealerListProps) => {
  const supabase = await createClient();

  const { data: offers, error: offersError } = await supabase
    .from("dealer_motorcycles")
    .select(
      "id, dealer_id, test_ride_duration_minutes, allow_customer_configuration, minimum_booking_notice_hours",
    )
    .eq("motorcycle_id", motorcycleId)
    .eq("is_available_for_test_rides", true);

  if (offersError) {
    throw new Error(offersError.message);
  }

  const dealerIds = (offers ?? []).map((offer) => offer.dealer_id);

  const { data: dealersData, error: dealersError } =
    dealerIds.length > 0
      ? await supabase
          .from("dealers")
          .select("*")
          .in("id", dealerIds)
          .eq("is_active", true)
          .eq("approval_status", "approved")
      : { data: [], error: null };

  if (dealersError) {
    throw new Error(dealersError.message);
  }

  const { data: photosData } = dealerIds.length
    ? await supabase
        .from("dealer_photos")
        .select("dealer_id, kind, image_url")
        .in("dealer_id", dealerIds)
        .order("sort_order")
    : { data: [] };
  const photos = photosData ?? [];

  const versions = await getOfferedVersions(
    supabase,
    (offers ?? []).map((offer) => offer.id),
  );
  const versionsByDealer = new Map(
    (offers ?? []).map((offer) => [offer.dealer_id, versions.get(offer.id) ?? []]),
  );

  const availableDealers: Dealer[] = (dealersData ?? []).map((dealer) => {
    const offer = offers?.find((item) => item.dealer_id === dealer.id);

    return {
      id: dealer.id,
      name: dealer.name,
      description: dealer.description ?? "",
      contact: {
        email: dealer.email ?? "",
        phone: dealer.phone ?? "",
        ...(dealer.website ? { website: dealer.website } : {}),
      },
      address: {
        street: dealer.street,
        postcode: dealer.postcode,
        city: dealer.city,
        country: dealer.country,
        ...(dealer.latitude !== null ? { latitude: dealer.latitude } : {}),
        ...(dealer.longitude !== null ? { longitude: dealer.longitude } : {}),
      },
      openingHours: [],
      motorcycleIds: [motorcycleId],
      settings: {
        allowTechnicalConfiguration:
          offer?.allow_customer_configuration ?? false,
        allowAutomaticConfirmation: false,
        defaultTestRideDuration: offer?.test_ride_duration_minutes ?? 30,
        minimumBookingNoticeHours: offer?.minimum_booking_notice_hours ?? 2,
      },
      safetyEquipmentAvailable: [],
      logo: photos.find((photo) => photo.dealer_id === dealer.id && photo.kind === "logo")?.image_url,
      photos: photos
        .filter((photo) => photo.dealer_id === dealer.id && photo.kind === "showroom")
        .map((photo) => photo.image_url),
      isActive: dealer.is_active,
    };
  });

  const search = postcode.trim().toLowerCase();

  const filteredDealers = availableDealers.filter(
    (dealer) =>
      !search ||
      dealer.address.postcode.toLowerCase().includes(search) ||
      dealer.address.city.toLowerCase().includes(search),
  );

  if (filteredDealers.length === 0) {
    return (
      <div className="dt-card p-8 text-center">
        <h3 className="font-semibold text-[var(--heading-ink)]">
          No dealers found
        </h3>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          {search
            ? "Try another postcode or city."
            : "No dealer offers test rides on this motorcycle right now."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {filteredDealers.map((dealer) => (
        <DealerCard
          key={dealer.id}
          dealer={dealer}
          motorcycleSlug={motorcycleSlug}
          versions={versionsByDealer.get(dealer.id) ?? []}
        />
      ))}
    </div>
  );
};

export default DealerList;
