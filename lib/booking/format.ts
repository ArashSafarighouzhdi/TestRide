const TIME_ZONE = "Europe/Stockholm";

export const formatTestRideTime = (startsAt: string, endsAt: string) => {
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(startsAt));

  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${date}, ${time.format(new Date(startsAt))}–${time.format(
    new Date(endsAt),
  )}`;
};

export const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
};

export const formatDate = (value: string | null | undefined) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

export const formatTime = (value: string) => {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
};

export const formatDayShort = (value: string) => {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(value));
};

export const withVersion = (name: string, snapshot: unknown) => {
  const version =
    snapshot && typeof snapshot === "object" && "variant_name" in snapshot
      ? (snapshot as { variant_name?: unknown }).variant_name
      : null;

  return typeof version === "string" && version.trim()
    ? `${name} · ${version.trim()}`
    : name;
};
