import { createClient } from "@/lib/supabase/serverClient";
import { getOfferedVersions, type OfferedVersion } from "@/lib/booking/versions";

export type DealerOffer = {
  dealerId: string;
  name: string;
  city: string;
  salePrice: number | null;
  versions: OfferedVersion[];
};

export type DealerPriceRow = {
  label: string | null;
  amount: number;
  href: string;
};

export type DealerPrices = {
  dealerId: string;
  name: string;
  city: string;
  rows: DealerPriceRow[];
};

export const buildDealerPrices = (
  offers: DealerOffer[],
  motorcycleSlug: string,
): DealerPrices[] => {
  const dealersHref = `/motorcycles/${motorcycleSlug}/dealers`;

  return offers
    .map((offer) => {
      const bookHref = `${dealersHref}/${offer.dealerId}/availability`;
      const priced = offer.versions.filter((version) => version.price !== null);

      let rows: DealerPriceRow[];

      if (priced.length > 0) {
        rows = priced.map((version) => ({
          label: version.name,
          amount: version.price as number,
          href: `${bookHref}?version=${version.id}`,
        }));
      } else if (offer.salePrice !== null) {
        rows = [
          {
            label: null,
            amount: offer.salePrice,
            href:
              offer.versions.length === 0
                ? bookHref
                : offer.versions.length === 1
                  ? `${bookHref}?version=${offer.versions[0].id}`
                  : dealersHref,
          },
        ];
      } else {
        rows = [];
      }

      return { dealerId: offer.dealerId, name: offer.name, city: offer.city, rows };
    })
    .filter((dealer) => dealer.rows.length > 0)
    .sort(
      (a, b) =>
        Math.min(...a.rows.map((row) => row.amount)) -
          Math.min(...b.rows.map((row) => row.amount)) ||
        a.name.localeCompare(b.name),
    );
};

export const getDealerPrices = async (
  motorcycleId: string,
  motorcycleSlug: string,
): Promise<DealerPrices[]> => {
  const supabase = await createClient();

  const { data: offers, error } = await supabase
    .from("dealer_motorcycles")
    .select("id, dealer_id, price_sek, dealers!inner(name, city, is_active, approval_status)")
    .eq("motorcycle_id", motorcycleId)
    .eq("is_available_for_test_rides", true)
    .eq("dealers.is_active", true)
    .eq("dealers.approval_status", "approved");

  if (error) {
    throw new Error(error.message);
  }

  const versions = await getOfferedVersions(
    supabase,
    (offers ?? []).map((offer) => offer.id),
  );

  return buildDealerPrices(
    (offers ?? []).map((offer) => ({
      dealerId: offer.dealer_id,
      name: offer.dealers.name,
      city: offer.dealers.city,
      salePrice: offer.price_sek === null ? null : Number(offer.price_sek),
      versions: versions.get(offer.id) ?? [],
    })),
    motorcycleSlug,
  );
};
