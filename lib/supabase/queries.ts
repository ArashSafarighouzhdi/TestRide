import { createClient } from "@/lib/supabase/serverClient";
import type { Motorcycle } from "@/types/motorcycle";

export const getOfferedMotorcycleIds = async (): Promise<Set<string>> => {
  const supabase = await createClient();

  const { data: offers, error: offersError } = await supabase
    .from("dealer_motorcycles")
    .select("id, motorcycle_id, dealer_id")
    .eq("is_available_for_test_rides", true);

  if (offersError) {
    throw new Error(offersError.message);
  }

  const dealerIds = [...new Set((offers ?? []).map((offer) => offer.dealer_id))];

  const { data: dealers, error: dealersError } = dealerIds.length
    ? await supabase
        .from("dealers")
        .select("id")
        .in("id", dealerIds)
        .eq("is_active", true)
        .eq("approval_status", "approved")
    : { data: [], error: null };

  if (dealersError) {
    throw new Error(dealersError.message);
  }

  const activeDealers = new Set((dealers ?? []).map((dealer) => dealer.id));
  const activeOffers = (offers ?? []).filter((offer) => activeDealers.has(offer.dealer_id));

  const from = new Date();
  const to = new Date(from.getTime() + 90 * 24 * 60 * 60 * 1000);

  const bookable = await Promise.all(
    activeOffers.map(async (offer) => {
      const { data, error } = await supabase
        .rpc("get_bookable_slots", {
          p_dealer_motorcycle_id: offer.id,
          p_from: from.toISOString(),
          p_to: to.toISOString(),
        })
        .limit(1);

      if (error) {
        throw new Error(error.message);
      }

      return (data ?? []).length > 0;
    }),
  );

  return new Set(
    activeOffers
      .filter((_, index) => bookable[index])
      .map((offer) => offer.motorcycle_id),
  );
};

export const getMotorcycles = async (): Promise<Motorcycle[]> => {
  const supabase = await createClient();
  const offeredIds = await getOfferedMotorcycleIds();

  const { data, error } = await supabase
    .from("motorcycles")
    .select(
      `
      *,
      motorcycle_images (
        id,
        image_url,
        alt_text,
        is_primary
      ),
      motorcycle_variants (
        id,
        name,
        power_kw,
        licence_category,
        transmission,
        price_sek,
        torque_nm,
        gearbox,
        is_active
      )
    `,
    )
    .eq("status", "published")
    .order("brand");

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).filter((item) => offeredIds.has(item.id)).map((item) => {
    const variants = item.motorcycle_variants.filter(
      (variant) => variant.is_active,
    );

    const categories = [
      ...new Set(
        variants
          .map((variant) => variant.licence_category)
          .filter(
            (category): category is "A" | "A2" | "A1" => category !== null,
          ),
      ),
    ];

    const primaryVariant = variants[0];

    return {
      id: item.id,
      slug: item.slug,
      brand: item.brand,
      model: item.model,
      displayName: item.display_name,
      year: item.model_year,
      category: item.category ?? "",
      price: {
        amount: Math.min(
          ...variants.map((variant) => variant.price_sek ?? Infinity),
        ),
        currency: "SEK",
        priceType: "Starting from",
      },
      engineCapacity: item.engine_capacity_cc ?? 0,
      power: item.power_kw ?? 0,
      torque: item.torque_nm ?? 0,
      specs: {
        engineType: item.engine_type ?? "",
        cylinders: item.cylinders ?? 0,
        cooling: item.cooling ?? "",
        fuelSystem: item.fuel_system ?? "",
        transmission: item.transmission ?? "",
        gearbox: item.gearbox ?? "",
        fuelType: item.fuel_type ?? "",
        fuelConsumption: item.fuel_consumption ?? 0,
        fuelTankCapacity: item.fuel_tank_capacity_l ?? 0,
        weight: item.weight_kg ?? 0,
        seatHeight: item.seat_height_mm ?? 0,
        length: item.length_mm ?? 0,
        width: item.width_mm ?? 0,
        height: item.height_mm ?? 0,
        wheelbase: item.wheelbase_mm ?? 0,
        frontBrake: item.front_brake ?? "",
        rearBrake: item.rear_brake ?? "",
        abs: item.abs ?? false,
      },
      description: item.description ?? "",
      technicalDetails: item.technical_details,
      licence: categories.join(" / "),
      licenceRequirements: {
        availableCategories: categories,
        minimumAge: item.minimum_age ?? 0,
        notes: "",
      },
      safetyEquipment: [],
      images: item.motorcycle_images.map((image) => ({
        id: image.id,
        url: image.image_url,
        alt: image.alt_text ?? item.display_name,
        isPrimary: image.is_primary,
      })),
      variants: variants.map((variant) => ({
        id: variant.id,
        name: variant.name,
        powerKw: variant.power_kw ?? 0,
        licenceCategory: variant.licence_category ?? "A",
        transmission:
          variant.transmission === "Automatic" ? "Automatic" : "Manual",
        priceSek: variant.price_sek ?? 0,
      })),
      features: [],
      source: {
        name: item.source_name ?? "",
        url: item.source_url ?? "",
        modelYear: item.source_model_year ?? item.model_year,
        verifiedFields: item.verified_fields,
      },
      isActive: true,
      isFeatured: false,
    };
  });
};

export const findMotorcycle = async (
  slugOrId: string,
): Promise<{ motorcycle: Motorcycle | null; isOldAddress: boolean }> => {
  const motorcycles = await getMotorcycles();
  const bySlug = motorcycles.find((item) => item.slug === slugOrId);

  if (bySlug) {
    return { motorcycle: bySlug, isOldAddress: false };
  }

  const byId = motorcycles.find((item) => item.id === slugOrId);
  return { motorcycle: byId ?? null, isOldAddress: Boolean(byId) };
};
