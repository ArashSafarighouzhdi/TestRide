export const DEALER_ID = "20000000-0000-4000-8000-000000000001";
export const USER_ID = "40000000-0000-4000-8000-000000000001";
export const DM_ID = "30000000-0000-4000-8000-000000000001";
export const UNIT_ID = "50000000-0000-4000-8000-000000000001";

export const dealer = {
  id: DEALER_ID,
  name: "TESTDEALER",
  city: "Stockholm",
  email: "dealer@test.se",
  approval_status: "approved",
  is_active: true,
};

export const weekdayOpeningHours = [1, 2, 3, 4, 5].map((day) => ({
  dealer_id: DEALER_ID,
  day_of_week: day,
  opens_at: "09:00:00",
  closes_at: "17:00:00",
}));

export const form = (values: Record<string, string | string[]>) => {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) formData.append(key, item);
  }
  return formData;
};

export const stockholmTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Stockholm",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));

export const stockholmWeekday = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", weekday: "short" }).format(new Date(iso));
