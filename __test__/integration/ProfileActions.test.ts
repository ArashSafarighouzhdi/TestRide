import { SaveShowroomHours } from "@/actions/dealer-profile-actions";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, DM_ID, USER_ID, dealer, form, weekdayOpeningHours } from "../helpers/dealer";

const mockContext: { current: unknown } = { current: null };
jest.mock("@/lib/dealer/context", () => ({ getDealerContext: async () => mockContext.current }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const NOW = new Date("2026-12-07T08:00:00Z");

let db: ReturnType<typeof createFakeSupabase>;

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  jest.spyOn(console, "error").mockImplementation(() => {});
  db = createFakeSupabase({
    dealer_opening_hours: weekdayOpeningHours,
    dealer_closed_days: [
      { id: "60000000-0000-4000-8000-000000000001", dealer_id: DEALER_ID, starts_on: "2026-12-24", ends_on: "2026-12-26", reason: "Christmas" },
      { id: "60000000-0000-4000-8000-000000000002", dealer_id: DEALER_ID, starts_on: "2026-12-31", ends_on: "2026-12-31", reason: null },
    ],
    dealer_motorcycles: [{ id: DM_ID, dealer_id: DEALER_ID, test_ride_duration_minutes: 30 }],
    availability_rules: [
      { dealer_motorcycle_id: DM_ID, day_of_week: 1, start_time: "09:00:00", end_time: "17:00:00", is_active: true },
    ],
    availability_slots: [],
  });
  mockContext.current = { supabase: db.client, user: { id: USER_ID }, dealer };
});

afterEach(() => {
  jest.useRealTimers();
});

const mondayOnly = { open_1: "on", start_1: "10:00", end_1: "15:00" };

describe("SaveShowroomHours", () => {
  test("replaces the opening hours", async () => {
    const result = await SaveShowroomHours(null, form({ ...mondayOnly, keepClosed: [] }));

    expect(result).toEqual({ success: "Saved. Existing bookings are kept." });
    expect(db.table("dealer_opening_hours")).toEqual([
      expect.objectContaining({ day_of_week: 1, opens_at: "10:00", closes_at: "15:00" }),
    ]);
  });

  test("keeps the closed days still in the list and removes the others", async () => {
    await SaveShowroomHours(null, form({ ...mondayOnly, keepClosed: "60000000-0000-4000-8000-000000000001" }));

    expect(db.table("dealer_closed_days").map((row) => row.reason)).toEqual(["Christmas"]);
  });

  test("adds new closed days", async () => {
    await SaveShowroomHours(
      null,
      form({
        ...mondayOnly,
        keepClosed: ["60000000-0000-4000-8000-000000000001", "60000000-0000-4000-8000-000000000002"],
        newClosed: "1",
        closedFrom_1: "2027-01-06",
        closedTo_1: "",
        closedReason_1: "Epiphany",
      }),
    );

    const added = db.table("dealer_closed_days").find((row) => row.reason === "Epiphany");
    expect(added).toEqual(
      expect.objectContaining({ starts_on: "2027-01-06", ends_on: "2027-01-06", created_by: USER_ID }),
    );
  });

  test("refuses a closed period that ends before it starts", async () => {
    const result = await SaveShowroomHours(
      null,
      form({ ...mondayOnly, newClosed: "1", closedFrom_1: "2027-01-10", closedTo_1: "2027-01-05" }),
    );

    expect(result).toEqual({ error: "Closed days: A closed period must end on or after the day it starts." });
    expect(db.table("dealer_opening_hours")).toHaveLength(5);
  });

  test("refuses times where the end is before the start", async () => {
    const result = await SaveShowroomHours(null, form({ open_1: "on", start_1: "15:00", end_1: "10:00" }));

    expect(result).toEqual({ error: "The end time must be after the start time." });
  });

  test("moves the motorcycle's test rides inside the new hours", async () => {
    await SaveShowroomHours(null, form(mondayOnly));

    const slots = db.table("availability_slots").filter((slot) => slot.is_open);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => String(slot.starts_at) >= "")).toBe(true);
    const hours = slots.map((slot) =>
      new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", hour: "2-digit", hourCycle: "h23" }).format(
        new Date(String(slot.starts_at)),
      ),
    );
    expect(Math.min(...hours.map(Number))).toBe(10);
    expect(Math.max(...hours.map(Number))).toBe(14);
  });

  test("warns when the showroom has no opening hours left", async () => {
    const result = await SaveShowroomHours(null, form({}));

    expect(result).toEqual({
      success: "Saved. The showroom has no opening hours now, so customers cannot book.",
    });
  });

  test("shows a friendly error when the database fails", async () => {
    db = createFakeSupabase({ dealer_opening_hours: [] }, { fail: { table: "dealer_opening_hours", op: "delete" } });
    mockContext.current = { supabase: db.client, user: { id: USER_ID }, dealer };

    const result = await SaveShowroomHours(null, form(mondayOnly));

    expect(result).toEqual({ error: "Something went wrong. Please try again." });
  });
});
