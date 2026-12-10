import { describeOpeningHours, type DayLimit } from "@/lib/dealer/hours";

const week = (days: Partial<Record<number, DayLimit>>) => {
  const hours: Record<number, DayLimit> = {};
  for (let day = 0; day <= 6; day += 1) hours[day] = days[day] ?? null;
  return hours;
};

describe("describeOpeningHours", () => {
  test("joins weekdays with the same hours", () => {
    const tenToThree = { start: "10:00", end: "15:00" };
    expect(
      describeOpeningHours(week({ 1: tenToThree, 2: tenToThree, 3: tenToThree, 4: tenToThree, 5: tenToThree })),
    ).toBe("Monday–Friday 10:00–15:00");
  });

  test("lists days with different hours separately", () => {
    expect(
      describeOpeningHours(
        week({
          1: { start: "09:00", end: "17:00" },
          2: { start: "09:00", end: "17:00" },
          6: { start: "10:00", end: "14:00" },
        }),
      ),
    ).toBe("Monday–Tuesday 09:00–17:00, Saturday 10:00–14:00");
  });

  test("does not join days with a closed day between them", () => {
    const hours = { start: "10:00", end: "15:00" };
    expect(describeOpeningHours(week({ 1: hours, 3: hours }))).toBe(
      "Monday 10:00–15:00, Wednesday 10:00–15:00",
    );
  });

  test("puts Sunday last", () => {
    const hours = { start: "10:00", end: "15:00" };
    expect(describeOpeningHours(week({ 0: hours, 6: hours }))).toBe("Saturday–Sunday 10:00–15:00");
  });

  test("is empty when the showroom has no opening hours", () => {
    expect(describeOpeningHours(week({}))).toBe("");
  });
});
