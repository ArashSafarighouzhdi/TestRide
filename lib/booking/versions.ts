import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

export type OfferedVersion = {
  id: string;
  name: string;
  price: number | null;
};

type VersionRow = {
  dealer_motorcycle_id: string;
  variant_id: string;
  dealer_price_sek: number | null;
  motorcycle_variants: { name: string; is_active: boolean } | null;
};

export const groupOfferedVersions = (rows: VersionRow[]) => {
  const versions = new Map<string, OfferedVersion[]>();

  for (const row of rows) {
    if (!row.motorcycle_variants?.is_active) continue;

    const list = versions.get(row.dealer_motorcycle_id) ?? [];
    list.push({
      id: row.variant_id,
      name: row.motorcycle_variants.name,
      price: row.dealer_price_sek === null ? null : Number(row.dealer_price_sek),
    });
    versions.set(row.dealer_motorcycle_id, list);
  }

  for (const list of versions.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  return versions;
};

export const getOfferedVersions = async (
  supabase: SupabaseClient<Database>,
  dealerMotorcycleIds: string[],
) => {
  if (dealerMotorcycleIds.length === 0) {
    return new Map<string, OfferedVersion[]>();
  }

  const { data, error } = await supabase
    .from("dealer_motorcycle_variants")
    .select("dealer_motorcycle_id, variant_id, dealer_price_sek, motorcycle_variants(name, is_active)")
    .in("dealer_motorcycle_id", dealerMotorcycleIds)
    .eq("is_available", true);

  if (error) {
    throw new Error(error.message);
  }

  return groupOfferedVersions(data ?? []);
};
