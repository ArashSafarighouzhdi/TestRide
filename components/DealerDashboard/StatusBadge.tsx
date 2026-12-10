const LABELS: Record<string, string> = {
  pending_dealer_confirmation: "Waiting for you",
  confirmed: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
};

const STYLES: Record<string, string> = {
  pending_dealer_confirmation: "bg-amber-100 text-amber-800 ring-amber-200",
  confirmed: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  rejected: "bg-red-100 text-red-700 ring-red-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  completed: "bg-blue-100 text-blue-800 ring-blue-200",
};

export const statusLabel = (status: string) => {
  return LABELS[status] ?? status;
};

const StatusBadge = ({ status }: { status: string }) => {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
        STYLES[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
};

export default StatusBadge;
