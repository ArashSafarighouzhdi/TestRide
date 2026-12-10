import "server-only";

import { getDealerContext } from "@/lib/dealer/context";

const TIME_ZONE = "Europe/Stockholm";

export const SCHEDULE_DAYS_AHEAD = 90;

const stockholmOffsetMinutes = (utcMs: number) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );

  return Math.round((asUtc - utcMs) / 60000);
};

export const stockholmToUtc = (date: string, time: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const guess = Date.UTC(year, month - 1, day, hour, minute);

  let result = guess - stockholmOffsetMinutes(guess) * 60000;
  result = guess - stockholmOffsetMinutes(result) * 60000;

  return new Date(result);
};

export const stockholmToday = () => {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(
    new Date(),
  );
};

const addDays = (date: string, days: number) => {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
};

const dayOfWeek = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

const minutesOf = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const timeOf = (minutes: number) => {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(
    minutes % 60,
  ).padStart(2, "0")}`;
};

type SupabaseClient = Awaited<ReturnType<typeof getDealerContext>>["supabase"];

export const syncSlots = async (
  supabase: SupabaseClient,
  dealerMotorcycleId: string,
) => {
  const { data: dealerMotorcycle, error: dmError } = await supabase
    .from("dealer_motorcycles")
    .select("id, dealer_id, test_ride_duration_minutes")
    .eq("id", dealerMotorcycleId)
    .single();

  if (dmError) throw dmError;

  const { data: openingHours, error: hoursError } = await supabase
    .from("dealer_opening_hours")
    .select("day_of_week, opens_at, closes_at")
    .eq("dealer_id", dealerMotorcycle.dealer_id);

  if (hoursError) throw hoursError;

  const opening = new Map(
    (openingHours ?? []).map((row) => [
      row.day_of_week,
      { start: minutesOf(row.opens_at), end: minutesOf(row.closes_at) },
    ]),
  );

  const { data: rules, error: rulesError } = await supabase
    .from("availability_rules")
    .select("day_of_week, start_time, end_time, valid_from, valid_until")
    .eq("dealer_motorcycle_id", dealerMotorcycleId)
    .eq("is_active", true);

  if (rulesError) throw rulesError;

  const duration = dealerMotorcycle.test_ride_duration_minutes;
  const now = Date.now();
  const today = stockholmToday();
  const wanted = new Map<string, { starts_at: string; ends_at: string }>();

  for (let offset = 0; offset <= SCHEDULE_DAYS_AHEAD; offset += 1) {
    const date = addDays(today, offset);
    const weekday = dayOfWeek(date);

    for (const rule of rules) {
      if (rule.day_of_week !== weekday) continue;
      if (rule.valid_from && date < rule.valid_from) continue;
      if (rule.valid_until && date > rule.valid_until) continue;

      const open = opening.get(weekday);
      if (!open) continue;

      const end = Math.min(minutesOf(rule.end_time), open.end);

      for (
        let start = Math.max(minutesOf(rule.start_time), open.start);
        start + duration <= end;
        start += duration
      ) {
        const startsAt = stockholmToUtc(date, timeOf(start));
        if (startsAt.getTime() <= now) continue;

        const endsAt = new Date(startsAt.getTime() + duration * 60000);
        wanted.set(startsAt.toISOString(), {
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
        });
      }
    }
  }

  const existing: { id: string; starts_at: string; is_open: boolean }[] = [];

  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("availability_slots")
      .select("id, starts_at, is_open")
      .eq("dealer_motorcycle_id", dealerMotorcycleId)
      .gt("starts_at", new Date(now).toISOString())
      .order("starts_at")
      .range(from, from + 999);

    if (error) throw error;
    existing.push(...data);
    if (data.length < 1000) break;
  }

  const rows = [...wanted.values()].map((slot) => ({
    dealer_motorcycle_id: dealerMotorcycleId,
    starts_at: slot.starts_at,
    ends_at: slot.ends_at,
    is_open: true,
  }));

  for (let index = 0; index < rows.length; index += 500) {
    const { error } = await supabase
      .from("availability_slots")
      .upsert(rows.slice(index, index + 500), {
        onConflict: "dealer_motorcycle_id,starts_at",
      });

    if (error) throw error;
  }

  const toClose = existing
    .filter(
      (slot) =>
        slot.is_open && !wanted.has(new Date(slot.starts_at).toISOString()),
    )
    .map((slot) => slot.id);

  for (let index = 0; index < toClose.length; index += 200) {
    const { error } = await supabase
      .from("availability_slots")
      .update({ is_open: false })
      .in("id", toClose.slice(index, index + 200));

    if (error) throw error;
  }

  return { open: rows.length, closed: toClose.length };
};

export const keepSchedulesFresh = async (
  supabase: SupabaseClient,
  dealerId: string,
) => {
  const { data: dealerMotorcycles, error } = await supabase
    .from("dealer_motorcycles")
    .select("id, availability_rules!inner(id)")
    .eq("dealer_id", dealerId)
    .eq("availability_rules.is_active", true);

  if (error) throw error;

  const threshold = stockholmToUtc(addDays(stockholmToday(), 80), "00:00");

  for (const dm of dealerMotorcycles ?? []) {
    const { data: last } = await supabase
      .from("availability_slots")
      .select("starts_at")
      .eq("dealer_motorcycle_id", dm.id)
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!last || new Date(last.starts_at) < threshold) {
      await syncSlots(supabase, dm.id);
    }
  }
};
