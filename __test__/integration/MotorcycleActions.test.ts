import {
  AddDealerMotorcycle,
  SaveTestRideSetup,
  SaveVariants,
  SetAvailability,
} from "@/actions/dealer-motorcycle-actions";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, DM_ID, UNIT_ID, USER_ID, dealer, form, weekdayOpeningHours } from "../helpers/dealer";

const mockContext: { current: unknown } = { current: null };
jest.mock("@/lib/dealer/context", () => ({ getDealerContext: async () => mockContext.current }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const MOTORCYCLE_ID = "10000000-0000-4000-8000-000000000002";
const VARIANT_ID = "70000000-0000-4000-8000-000000000001";

let db: ReturnType<typeof createFakeSupabase>;

const useDb = (tables: Record<string, object[]>, options = {}) => {
  db = createFakeSupabase(tables as Record<string, Record<string, unknown>[]>, options);
  mockContext.current = { supabase: db.client, user: { id: USER_ID }, dealer };
};

const baseTables = () => ({
  dealer_opening_hours: weekdayOpeningHours,
  dealer_motorcycles: [
    {
      id: DM_ID,
      dealer_id: DEALER_ID,
      motorcycle_id: MOTORCYCLE_ID,
      test_ride_duration_minutes: 30,
      is_available_for_test_rides: false,
    },
  ],
  availability_rules: [
    { id: "r-old", dealer_motorcycle_id: DM_ID, day_of_week: 1, start_time: "09:00:00", end_time: "17:00:00", is_active: true },
  ],
  motorcycle_inventory_units: [
    { id: UNIT_ID, dealer_motorcycle_id: DM_ID, unit_label: "Unit 1", status: "available", registration_number: null, notes: null },
  ],
  availability_slots: [],
});

const setupForm = (values: Record<string, string | string[]> = {}) =>
  form({
    dealerMotorcycleId: DM_ID,
    duration: "60",
    notice: "2",
    price: "",
    open_1: "on",
    start_1: "10:00",
    end_1: "12:00",
    unitId: UNIT_ID,
    [`status_${UNIT_ID}`]: "available",
    [`registration_${UNIT_ID}`]: "",
    [`notes_${UNIT_ID}`]: "",
    ...values,
  });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date("2026-12-07T08:00:00Z"), doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  jest.spyOn(console, "error").mockImplementation(() => {});
  useDb(baseTables());
});

afterEach(() => {
  jest.useRealTimers();
});

describe("SaveTestRideSetup", () => {
  test("saves times, settings and bikes with one Save", async () => {
    const result = await SaveTestRideSetup(null, setupForm({ price: "109900" }));

    expect(result?.success).toMatch(/^Saved\. \d+ test ride times in the next 90 days\.$/);
    expect(db.table("dealer_motorcycles")[0]).toEqual(
      expect.objectContaining({ price_sek: 109900, test_ride_duration_minutes: 60, minimum_booking_notice_hours: 2 }),
    );
  });

  test("switches the old times off and adds the new ones", async () => {
    await SaveTestRideSetup(null, setupForm());

    const rules = db.table("availability_rules");
    expect(rules.find((rule) => rule.id === "r-old")?.is_active).toBe(false);
    expect(rules.filter((rule) => rule.is_active)).toEqual([
      expect.objectContaining({ day_of_week: 1, start_time: "10:00", end_time: "12:00", slot_duration_minutes: 60 }),
    ]);
  });

  test("refuses times outside the opening hours", async () => {
    const result = await SaveTestRideSetup(null, setupForm({ start_1: "08:00" }));

    expect(result).toEqual({ error: "Monday: test rides must be between 09:00 and 17:00 (opening hours)." });
    expect(db.table("availability_rules").find((rule) => rule.id === "r-old")?.is_active).toBe(true);
  });

  test("refuses a day the showroom is closed", async () => {
    const result = await SaveTestRideSetup(null, setupForm({ open_6: "on", start_6: "10:00", end_6: "12:00" }));

    expect(result).toEqual({ error: "Saturday: the showroom is closed. Change the opening hours in Profile." });
  });

  test("changes the status of a bike", async () => {
    await SaveTestRideSetup(null, setupForm({ [`status_${UNIT_ID}`]: "maintenance", [`notes_${UNIT_ID}`]: "New tyres" }));

    expect(db.table("motorcycle_inventory_units")[0]).toEqual(
      expect.objectContaining({ status: "maintenance", notes: "New tyres" }),
    );
  });

  test("refuses an unknown bike status", async () => {
    const result = await SaveTestRideSetup(null, setupForm({ [`status_${UNIT_ID}`]: "stolen" }));

    expect(result).toEqual({ error: "Check the bikes and try again." });
  });

  test("adds new bikes with the next free label", async () => {
    await SaveTestRideSetup(null, setupForm({ newRegistration: ["ABC123", ""] }));

    const labels = db.table("motorcycle_inventory_units").map((unit) => [unit.unit_label, unit.registration_number]);
    expect(labels).toEqual([
      ["Unit 1", null],
      ["Unit 2", "ABC123"],
      ["Unit 3", null],
    ]);
  });

  test("refuses a registration longer than 20 characters", async () => {
    const result = await SaveTestRideSetup(null, setupForm({ newRegistration: "X".repeat(21) }));

    expect(result).toEqual({ error: "A registration number is at most 20 characters." });
  });

  test("creates bookable times inside the chosen hours", async () => {
    await SaveTestRideSetup(null, setupForm());

    const slots = db.table("availability_slots").filter((slot) => slot.is_open);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => /T(09|10):00:00/.test(String(slot.starts_at)))).toBe(true);
  });

  test("says customers cannot book without times", async () => {
    const values = setupForm();
    values.delete("open_1");

    const result = await SaveTestRideSetup(null, values);

    expect(result).toEqual({ success: "Saved. There are no test ride times now, so customers cannot book." });
  });

  test("refuses a motorcycle of another dealer", async () => {
    useDb({ ...baseTables(), dealer_motorcycles: [{ id: DM_ID, dealer_id: "someone-else" }] });

    expect(await SaveTestRideSetup(null, setupForm())).toEqual({ error: "Motorcycle not found." });
  });

  test("refuses a test ride shorter than 5 minutes", async () => {
    expect(await SaveTestRideSetup(null, setupForm({ duration: "3" }))).toEqual({
      error: "A test ride is at least 5 minutes.",
    });
  });
});

describe("SetAvailability", () => {
  test("cannot turn bookings on before the setup is done", async () => {
    const result = await SetAvailability(null, form({ dealerMotorcycleId: DM_ID, available: "true" }));

    expect(result).toEqual({ error: "Bookings can be turned on when there are free times in the next 90 days." });
    expect(db.table("dealer_motorcycles")[0].is_available_for_test_rides).toBe(false);
  });

  test("turns bookings on when everything is ready", async () => {
    await SaveTestRideSetup(null, setupForm());

    const result = await SetAvailability(null, form({ dealerMotorcycleId: DM_ID, available: "true" }));

    expect(result).toEqual({ success: "Customers can now book this motorcycle." });
    expect(db.table("dealer_motorcycles")[0].is_available_for_test_rides).toBe(true);
  });

  test("can always turn bookings off", async () => {
    const result = await SetAvailability(null, form({ dealerMotorcycleId: DM_ID, available: "false" }));

    expect(result).toEqual({ success: "Bookings are turned off. Existing bookings are kept." });
  });

  test("refuses a wrong id", async () => {
    expect(await SetAvailability(null, form({ dealerMotorcycleId: "abc", available: "false" }))).toEqual({
      error: "Motorcycle not found.",
    });
  });
});

describe("AddDealerMotorcycle", () => {
  const OTHER = "10000000-0000-4000-8000-000000000009";

  test("adds the motorcycle with bookings off and opens its page", async () => {
    await expect(
      AddDealerMotorcycle(null, form({ motorcycleId: OTHER, duration: "30", notice: "2", price: "" })),
    ).rejects.toThrow(/^REDIRECT \/dealer\/dashboard\/motorcycles\/.+\?added=1$/);

    const added = db.table("dealer_motorcycles").find((row) => row.motorcycle_id === OTHER);
    expect(added).toEqual(expect.objectContaining({ dealer_id: DEALER_ID, is_available_for_test_rides: false }));
  });

  test("uses the opening hours as test ride times when asked", async () => {
    await expect(
      AddDealerMotorcycle(null, form({ motorcycleId: OTHER, duration: "30", notice: "2", price: "", defaultHours: "on" })),
    ).rejects.toThrow("REDIRECT");

    const added = db.table("dealer_motorcycles").find((row) => row.motorcycle_id === OTHER)!;
    const rules = db.table("availability_rules").filter((rule) => rule.dealer_motorcycle_id === added.id);
    expect(rules.map((rule) => rule.day_of_week)).toEqual([1, 2, 3, 4, 5]);
  });

  test("refuses a motorcycle that is already in the list", async () => {
    useDb(baseTables(), { unique: { dealer_motorcycles: [["dealer_id", "motorcycle_id"]] } });

    const result = await AddDealerMotorcycle(
      null,
      form({ motorcycleId: MOTORCYCLE_ID, duration: "30", notice: "2", price: "" }),
    );

    expect(result).toEqual({ error: "This motorcycle is already in your list." });
  });
});

describe("SaveVariants", () => {
  test("saves the versions and their prices", async () => {
    const result = await SaveVariants(
      null,
      form({
        dealerMotorcycleId: DM_ID,
        variantId: VARIANT_ID,
        [`available_${VARIANT_ID}`]: "on",
        [`price_${VARIANT_ID}`]: "99900",
        allowConfiguration: "on",
      }),
    );

    expect(result).toEqual({ success: "Technical options saved." });
    expect(db.table("dealer_motorcycle_variants")).toEqual([
      expect.objectContaining({ variant_id: VARIANT_ID, is_available: true, dealer_price_sek: 99900 }),
    ]);
    expect(db.table("dealer_motorcycles")[0].allow_customer_configuration).toBe(true);
  });

  test("refuses a negative price", async () => {
    const result = await SaveVariants(
      null,
      form({ dealerMotorcycleId: DM_ID, variantId: VARIANT_ID, [`price_${VARIANT_ID}`]: "-5" }),
    );

    expect(result).toEqual({ error: "The price cannot be negative." });
  });
});
