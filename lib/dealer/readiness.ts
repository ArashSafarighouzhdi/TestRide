import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

export type Readiness = {
  hasHours: boolean;
  hasReadyBike: boolean;
  hasFreeTimes: boolean;
  ready: boolean;
};

export const READINESS_STEPS: { key: Exclude<keyof Readiness, "ready">; label: string }[] = [
  { key: "hasHours", label: "Opening hours are set" },
  { key: "hasReadyBike", label: "At least one bike is ready for test rides" },
  { key: "hasFreeTimes", label: "There are free times in the next 90 days" },
];

export const missingText = (readiness: Readiness) =>
  READINESS_STEPS.filter((step) => !readiness[step.key])
    .map((step) => step.label.toLowerCase())
    .join(", ");

export const getReadiness = async (
  db: SupabaseClient<Database>,
  dealerMotorcycleIds: string[],
): Promise<Map<string, Readiness>> => {
  const result = new Map<string, Readiness>();
  if (dealerMotorcycleIds.length === 0) return result;

  const now = new Date().toISOString();

  const [rulesResult, unitsResult, ...slotResults] = await Promise.all([
    db
      .from("availability_rules")
      .select("dealer_motorcycle_id")
      .in("dealer_motorcycle_id", dealerMotorcycleIds)
      .eq("is_active", true),
    db
      .from("motorcycle_inventory_units")
      .select("dealer_motorcycle_id")
      .in("dealer_motorcycle_id", dealerMotorcycleIds)
      .eq("status", "available"),
    ...dealerMotorcycleIds.map((id) =>
      db
        .from("availability_slots")
        .select("id")
        .eq("dealer_motorcycle_id", id)
        .eq("is_open", true)
        .gt("starts_at", now)
        .limit(1),
    ),
  ]);

  const failed = [rulesResult, unitsResult, ...slotResults].find((item) => item.error);
  if (failed?.error) {
    throw new Error(`Could not check the motorcycle setup: ${failed.error.message}`);
  }

  const withHours = new Set((rulesResult.data ?? []).map((row) => row.dealer_motorcycle_id));
  const withBike = new Set((unitsResult.data ?? []).map((row) => row.dealer_motorcycle_id));

  dealerMotorcycleIds.forEach((id, index) => {
    const hasHours = withHours.has(id);
    const hasReadyBike = withBike.has(id);
    const hasFreeTimes = (slotResults[index].data ?? []).length > 0;

    result.set(id, {
      hasHours,
      hasReadyBike,
      hasFreeTimes,
      ready: hasHours && hasReadyBike && hasFreeTimes,
    });
  });

  return result;
};
