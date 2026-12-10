export const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Stockholm",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const formatTime = (value?: string | null) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Stockholm",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};

export const getStatusLabel = (status?: string) => {
  const labels: Record<string, string> = {
    pending_dealer_confirmation: "Waiting for dealer",
    confirmed: "Confirmed",
    rejected: "Declined by dealer",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[status || ""] || status || "Unknown";
};

export const getStatusStyle = (status?: string) => {
  switch (status) {
    case "confirmed":
      return "bg-emerald-100 text-emerald-800 ring-emerald-200";
    case "completed":
      return "bg-blue-100 text-blue-800 ring-blue-200";
    case "pending_dealer_confirmation":
      return "bg-amber-100 text-amber-800 ring-amber-200";
    case "cancelled":
    case "rejected":
      return "bg-red-100 text-red-700 ring-red-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
};
