import { getOpeningHours } from "@/lib/dealer/hours";
import { getReadiness, missingText } from "@/lib/dealer/readiness";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, DM_ID, weekdayOpeningHours } from "../helpers/dealer";

describe("getOpeningHours", () => {
  test("gives the hours of each open day and null for closed days", async () => {
    const db = createFakeSupabase({ dealer_opening_hours: weekdayOpeningHours });

    const hours = await getOpeningHours(db.client, DEALER_ID);

    expect(hours[1]).toEqual({ start: "09:00", end: "17:00" });
    expect(hours[0]).toBeNull();
    expect(hours[6]).toBeNull();
  });

  test("only reads the hours of the given dealer", async () => {
    const db = createFakeSupabase({
      dealer_opening_hours: [{ dealer_id: "other", day_of_week: 6, opens_at: "10:00:00", closes_at: "14:00:00" }],
    });

    const hours = await getOpeningHours(db.client, DEALER_ID);

    expect(Object.values(hours).every((day) => day === null)).toBe(true);
  });
});

describe("getReadiness", () => {
  const future = new Date(Date.now() + 86400000).toISOString();

  test("is ready with times, a ready bike and free times", async () => {
    const db = createFakeSupabase({
      availability_rules: [{ dealer_motorcycle_id: DM_ID, is_active: true }],
      motorcycle_inventory_units: [{ dealer_motorcycle_id: DM_ID, status: "available" }],
      availability_slots: [{ dealer_motorcycle_id: DM_ID, is_open: true, starts_at: future }],
    });

    const readiness = (await getReadiness(db.client, [DM_ID])).get(DM_ID);

    expect(readiness?.ready).toBe(true);
  });

  test("is not ready when every bike is in service", async () => {
    const db = createFakeSupabase({
      availability_rules: [{ dealer_motorcycle_id: DM_ID, is_active: true }],
      motorcycle_inventory_units: [{ dealer_motorcycle_id: DM_ID, status: "maintenance" }],
      availability_slots: [{ dealer_motorcycle_id: DM_ID, is_open: true, starts_at: future }],
    });

    const readiness = (await getReadiness(db.client, [DM_ID])).get(DM_ID)!;

    expect(readiness.ready).toBe(false);
    expect(missingText(readiness)).toBe("at least one bike is ready for test rides");
  });

  test("lists everything that is missing", async () => {
    const db = createFakeSupabase({});

    const readiness = (await getReadiness(db.client, [DM_ID])).get(DM_ID)!;

    expect(missingText(readiness)).toBe(
      "opening hours are set, at least one bike is ready for test rides, there are free times in the next 90 days",
    );
  });

  test("gives an empty answer for no motorcycles", async () => {
    const db = createFakeSupabase({});

    expect((await getReadiness(db.client, [])).size).toBe(0);
  });
});
