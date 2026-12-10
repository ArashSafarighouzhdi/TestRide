import { stockholmToUtc, stockholmToday, syncSlots } from "@/lib/dealer/schedule";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, DM_ID, stockholmTime, stockholmWeekday, weekdayOpeningHours } from "../helpers/dealer";

jest.mock("@/lib/dealer/context", () => ({ getDealerContext: jest.fn() }));

const NOW = new Date("2026-12-07T08:00:00Z");

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
});

afterEach(() => {
  jest.useRealTimers();
});

const setup = (rules: object[], extra: Record<string, object[]> = {}) =>
  createFakeSupabase({
    dealer_motorcycles: [{ id: DM_ID, dealer_id: DEALER_ID, test_ride_duration_minutes: 60 }],
    dealer_opening_hours: weekdayOpeningHours,
    availability_rules: rules.map((rule) => ({
      dealer_motorcycle_id: DM_ID,
      is_active: true,
      valid_from: null,
      valid_until: null,
      ...rule,
    })),
    availability_slots: [],
    ...extra,
  });

const openSlots = (db: ReturnType<typeof createFakeSupabase>) =>
  db.table("availability_slots").filter((slot) => slot.is_open) as { starts_at: string; ends_at: string }[];

describe("stockholmToUtc", () => {
  test("winter time is one hour ahead of UTC", () => {
    expect(stockholmToUtc("2026-12-08", "16:30").toISOString()).toBe("2026-12-08T15:30:00.000Z");
  });

  test("summer time is two hours ahead of UTC", () => {
    expect(stockholmToUtc("2026-06-10", "10:00").toISOString()).toBe("2026-06-10T08:00:00.000Z");
  });

  test("works on the day summer time starts", () => {
    expect(stockholmToUtc("2027-03-28", "10:00").toISOString()).toBe("2027-03-28T08:00:00.000Z");
  });

  test("works on the day summer time ends", () => {
    expect(stockholmToUtc("2026-10-25", "10:00").toISOString()).toBe("2026-10-25T09:00:00.000Z");
  });
});

describe("stockholmToday", () => {
  test("is the Swedish date, also just after midnight", () => {
    jest.setSystemTime(new Date("2026-12-07T23:30:00Z"));

    expect(stockholmToday()).toBe("2026-12-08");
  });
});

describe("syncSlots", () => {
  test("creates one-hour test rides on Mondays", async () => {
    const db = setup([{ day_of_week: 1, start_time: "09:00:00", end_time: "12:00:00" }]);

    await syncSlots(db.client, DM_ID);

    const slots = openSlots(db);
    expect(slots.length).toBeGreaterThan(0);
    for (const slot of slots) {
      expect(stockholmWeekday(slot.starts_at)).toBe("Mon");
      expect(["09:00", "10:00", "11:00"]).toContain(stockholmTime(slot.starts_at));
      expect(new Date(slot.ends_at).getTime() - new Date(slot.starts_at).getTime()).toBe(3600000);
    }
  });

  test("does not create times in the past", async () => {
    const db = setup([{ day_of_week: 1, start_time: "09:00:00", end_time: "12:00:00" }]);

    await syncSlots(db.client, DM_ID);

    const starts = openSlots(db).map((slot) => slot.starts_at);
    expect(starts).not.toContain("2026-12-07T08:00:00.000Z");
    expect(starts).toContain("2026-12-07T09:00:00.000Z");
  });

  test("keeps test rides inside the opening hours", async () => {
    const db = setup([{ day_of_week: 2, start_time: "07:00:00", end_time: "20:00:00" }]);

    await syncSlots(db.client, DM_ID);

    for (const slot of openSlots(db)) {
      expect(stockholmTime(slot.starts_at) >= "09:00").toBe(true);
      expect(stockholmTime(slot.ends_at) <= "17:00").toBe(true);
    }
  });

  test("creates nothing on a day the showroom is closed", async () => {
    const db = setup([{ day_of_week: 6, start_time: "10:00:00", end_time: "14:00:00" }]);

    const result = await syncSlots(db.client, DM_ID);

    expect(result.open).toBe(0);
    expect(openSlots(db)).toHaveLength(0);
  });

  test("respects valid until", async () => {
    const db = setup([
      { day_of_week: 1, start_time: "10:00:00", end_time: "11:00:00", valid_until: "2026-12-14" },
    ]);

    await syncSlots(db.client, DM_ID);

    expect(openSlots(db).map((slot) => slot.starts_at.slice(0, 10))).toEqual(["2026-12-07", "2026-12-14"]);
  });

  test("closes times that are no longer wanted", async () => {
    const db = setup([{ day_of_week: 1, start_time: "09:00:00", end_time: "10:00:00" }], {
      availability_slots: [
        {
          id: "old",
          dealer_motorcycle_id: DM_ID,
          starts_at: "2026-12-09T09:00:00.000Z",
          ends_at: "2026-12-09T10:00:00.000Z",
          is_open: true,
        },
      ],
    });

    const result = await syncSlots(db.client, DM_ID);

    expect(result.closed).toBe(1);
    expect(db.table("availability_slots").find((slot) => slot.id === "old")?.is_open).toBe(false);
  });

  test("running it twice gives the same times", async () => {
    const db = setup([{ day_of_week: 3, start_time: "09:00:00", end_time: "17:00:00" }]);

    await syncSlots(db.client, DM_ID);
    const first = db.table("availability_slots").length;
    await syncSlots(db.client, DM_ID);

    expect(db.table("availability_slots")).toHaveLength(first);
  });
});
