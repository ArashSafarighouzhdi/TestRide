import "server-only";

import { timeSchema } from "@/actions/schemas";
import type { getDealerContext } from "@/lib/dealer/context";

type SupabaseClient = Awaited<ReturnType<typeof getDealerContext>>["supabase"];

export type DayTimes = { day: number; start: string; end: string };
export type DayLimit = { start: string; end: string } | null;

const hhmm = (time: string) => time.slice(0, 5);

export const parseWeek = (
  formData: FormData,
): { days: DayTimes[] } | { error: string } => {
  const days: DayTimes[] = [];

  for (let day = 0; day <= 6; day += 1) {
    if (formData.get(`open_${day}`) !== "on") continue;

    const start = timeSchema.safeParse(formData.get(`start_${day}`));
    const end = timeSchema.safeParse(formData.get(`end_${day}`));

    if (!start.success || !end.success) {
      return { error: "Enter the times like 09:00." };
    }
    if (end.data <= start.data) {
      return { error: "The end time must be after the start time." };
    }

    days.push({ day, start: hhmm(start.data), end: hhmm(end.data) });
  }

  return { days };
};

export const getOpeningHours = async (
  supabase: SupabaseClient,
  dealerId: string,
): Promise<Record<number, DayLimit>> => {
  const { data, error } = await supabase
    .from("dealer_opening_hours")
    .select("day_of_week, opens_at, closes_at")
    .eq("dealer_id", dealerId);

  if (error) throw error;

  const hours: Record<number, DayLimit> = {};
  for (let day = 0; day <= 6; day += 1) hours[day] = null;
  for (const row of data ?? []) {
    hours[row.day_of_week] = { start: hhmm(row.opens_at), end: hhmm(row.closes_at) };
  }

  return hours;
};

export const hasOpeningHours = (hours: Record<number, DayLimit>) =>
  Object.values(hours).some(Boolean);

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const describeOpeningHours = (hours: Record<number, DayLimit>) => {
  const groups: { from: number; to: number; start: string; end: string }[] = [];

  for (const day of WEEK_ORDER) {
    const limit = hours[day];
    const last = groups.at(-1);

    if (!limit) continue;

    if (
      last &&
      WEEK_ORDER.indexOf(last.to) === WEEK_ORDER.indexOf(day) - 1 &&
      last.start === limit.start &&
      last.end === limit.end
    ) {
      last.to = day;
    } else {
      groups.push({ from: day, to: day, start: limit.start, end: limit.end });
    }
  }

  return groups
    .map(({ from, to, start, end }) => {
      const days = from === to ? DAY_NAMES[from] : `${DAY_NAMES[from]}–${DAY_NAMES[to]}`;
      return `${days} ${start}–${end}`;
    })
    .join(", ");
};

export const outsideOpeningHours = (
  days: DayTimes[],
  hours: Record<number, DayLimit>,
): DayTimes | null =>
  [...days]
    .sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7))
    .find((item) => {
      const limit = hours[item.day];
      return !limit || item.start < limit.start || item.end > limit.end;
    }) ?? null;
