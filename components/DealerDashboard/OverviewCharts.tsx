
export const ColumnChart = ({
  data,
  color = "bg-[var(--accent-blue)]",
  height = "h-36",
}: {
  data: { label: string; value: number; title: string; showLabel?: boolean; highlight?: boolean }[];
  color?: string;
  height?: string;
}) => {
  const max = Math.max(1, ...data.map((item) => item.value));

  return (
    <div>
      <div className={`flex ${height} items-end gap-[3px] border-b border-[var(--border)]`}>
        {data.map((item, index) => (
          <div
            key={index}
            title={item.title}
            className="group relative flex h-full flex-1 items-end"
          >
            <div
              className={`w-full rounded-t-[4px] transition group-hover:opacity-80 ${
                item.value === 0 ? "bg-[var(--border)]" : item.highlight ? "bg-[var(--brand-orange)]" : color
              }`}
              style={{ height: item.value === 0 ? "2px" : `${Math.max(6, (item.value / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px]">
        {data.map((item, index) => (
          <span
            key={index}
            className="flex-1 text-center text-[10px] font-semibold text-[var(--text-muted)]"
          >
            {item.showLabel === false ? "" : item.label}
          </span>
        ))}
      </div>
    </div>
  );
};

export const BarList = ({
  data,
  empty,
}: {
  data: { label: string; value: number }[];
  empty: string;
}) => {
  if (data.length === 0) {
    return <p className="text-sm text-[var(--text-muted)]">{empty}</p>;
  }

  const max = Math.max(1, ...data.map((item) => item.value));

  return (
    <ul className="space-y-3">
      {data.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-semibold text-[var(--heading-ink)]">{item.label}</span>
            <span className="shrink-0 font-bold text-[var(--label-ink)]">{item.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--value-box-bg)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};

export const ProgressRing = ({ percent }: { percent: number }) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const color = percent >= 100 ? "#059669" : percent >= 60 ? "#f97316" : "#e11d48";

  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--border)" strokeWidth="12" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
        />
      </svg>
      <span className="font-display absolute inset-0 flex flex-col items-center justify-center text-3xl text-[var(--heading-ink)]">
        {percent}%
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          ready
        </span>
      </span>
    </div>
  );
};

export const StackedBar = ({
  parts,
}: {
  parts: { label: string; value: number; color: string }[];
}) => {
  const total = parts.reduce((sum, part) => sum + part.value, 0);

  if (total === 0) {
    return <p className="text-sm text-[var(--text-muted)]">No finished test rides yet.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex h-4 overflow-hidden rounded-full bg-[var(--value-box-bg)]">
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <div
              key={part.label}
              title={`${part.label}: ${part.value}`}
              className={part.color}
              style={{ width: `${(part.value / total) * 100}%` }}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2">
            <span className={`h-3 w-3 rounded-full ${part.color}`} />
            <span className="text-[var(--label-ink)]">{part.label}</span>
            <strong className="text-[var(--heading-ink)]">
              {Math.round((part.value / total) * 100)}%
            </strong>
            <span className="text-xs text-[var(--text-muted)]">({part.value})</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
