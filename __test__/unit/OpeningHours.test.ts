import { hasOpeningHours, outsideOpeningHours, parseWeek } from "@/lib/dealer/hours";

const week = (values: Record<string, string>) => {
  const formData = new FormData();
  Object.entries(values).forEach(([key, value]) => formData.append(key, value));
  return formData;
};

const MONDAY_TO_FRIDAY = { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 0: null } as Record<
  number,
  { start: string; end: string } | null
>;
for (const day of [1, 2, 3, 4, 5]) MONDAY_TO_FRIDAY[day] = { start: "09:00", end: "17:00" };

describe("parseWeek", () => {
  test("reads only the ticked days", () => {
    const result = parseWeek(
      week({ open_1: "on", start_1: "09:00", end_1: "17:00", start_2: "10:00", end_2: "12:00" }),
    );

    expect(result).toEqual({ days: [{ day: 1, start: "09:00", end: "17:00" }] });
  });

  test("gives no days when nothing is ticked", () => {
    expect(parseWeek(week({}))).toEqual({ days: [] });
  });

  test("refuses an end time before the start time", () => {
    const result = parseWeek(week({ open_1: "on", start_1: "17:00", end_1: "09:00" }));

    expect(result).toEqual({ error: "The end time must be after the start time." });
  });

  test("refuses a time that is not like 09:00", () => {
    const result = parseWeek(week({ open_3: "on", start_3: "9", end_3: "17:00" }));

    expect(result).toEqual({ error: "Enter the times like 09:00." });
  });
});

describe("outsideOpeningHours", () => {
  test("accepts test ride times inside the opening hours", () => {
    const days = [{ day: 1, start: "10:00", end: "16:00" }];

    expect(outsideOpeningHours(days, MONDAY_TO_FRIDAY)).toBeNull();
  });

  test("finds times that start before the showroom opens", () => {
    const days = [{ day: 2, start: "08:00", end: "12:00" }];

    expect(outsideOpeningHours(days, MONDAY_TO_FRIDAY)).toEqual(days[0]);
  });

  test("finds times that end after the showroom closes", () => {
    const days = [{ day: 5, start: "15:00", end: "18:00" }];

    expect(outsideOpeningHours(days, MONDAY_TO_FRIDAY)).toEqual(days[0]);
  });

  test("finds a day when the showroom is closed", () => {
    const days = [{ day: 0, start: "10:00", end: "12:00" }];

    expect(outsideOpeningHours(days, MONDAY_TO_FRIDAY)).toEqual(days[0]);
  });

  test("reports Monday before Sunday", () => {
    const days = [
      { day: 0, start: "10:00", end: "12:00" },
      { day: 1, start: "07:00", end: "12:00" },
    ];

    expect(outsideOpeningHours(days, MONDAY_TO_FRIDAY)?.day).toBe(1);
  });
});

describe("hasOpeningHours", () => {
  test("is true when one day is open", () => {
    expect(hasOpeningHours(MONDAY_TO_FRIDAY)).toBe(true);
  });

  test("is false when every day is closed", () => {
    expect(hasOpeningHours({ 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null })).toBe(false);
  });
});
